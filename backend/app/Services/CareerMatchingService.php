<?php

namespace App\Services;

use App\Models\Career;
use App\Models\QuizAttempt;
use Illuminate\Support\Facades\DB;

/**
 * Interest Quiz scoring (v2).
 *
 * The quiz is 30 scenario questions; each chosen option adds weights to
 * preference dimensions. Scoring works on the *shape* of the student's
 * profile, not its size:
 *
 *  - dimension share = points earned in that dimension / total points.
 *    A flat profile (no clear preference) has near-equal shares.
 *  - quiz fit is the Pearson correlation between the student's centred
 *    share profile and each career's centred dimension vector, mapped to
 *    5-95. A flat profile correlates with nothing, so every career sits
 *    near 50 instead of producing a fake confident winner (the old
 *    cosine scoring gave identical results for all-agree, all-disagree
 *    and all-unsure answer sets).
 *  - overall = quiz fit, interest match and skill match, renormalised
 *    over the factors the user actually has. A brand-new user with no
 *    profile skills/interests is scored on quiz fit alone, so a clear
 *    profile shows a top match in the 75-92 range instead of ~40.
 */
class CareerMatchingService
{
    public const DIMENSIONS = [
        'analytical', 'creative', 'social', 'leadership', 'technical',
        'practical', 'research', 'communication', 'organization', 'entrepreneurship',
    ];

    public function complete(QuizAttempt $attempt): QuizAttempt
    {
        return DB::transaction(function () use ($attempt): QuizAttempt {
            $attempt->load(['answers.option', 'answers.question', 'user.skills', 'user.interests']);

            // Only answers to currently active questions count, so an
            // attempt started under an older question set still completes
            // cleanly after answering the new questions.
            $earned = array_fill_keys(self::DIMENSIONS, 0.0);
            foreach ($attempt->answers as $answer) {
                if (! $answer->question?->is_active) {
                    continue;
                }
                foreach ((array) $answer->option->dimension_weights as $dimension => $value) {
                    if (array_key_exists($dimension, $earned)) {
                        $earned[$dimension] += (float) $value;
                    }
                }
            }
            $total = max(1.0, array_sum($earned));
            $shares = array_map(fn ($points) => $points / $total, $earned);

            // Signal strength: how uneven the profile is. Random or flat
            // answering produces near-equal shares (std ~0.035) and must
            // not yield confident percentages; a clear preference profile
            // (std >= 0.07) is taken at full strength.
            $shareMean = array_sum($shares) / count($shares);
            $variance = array_sum(array_map(fn ($share) => ($share - $shareMean) ** 2, $shares)) / count($shares);
            $signal = min(1.0, sqrt($variance) / 0.07);

            // Display scores: flat profile = 0.5 on every bar, a dimension
            // taking double the average share reaches 1.0.
            $display = collect($shares)
                ->map(fn ($share) => round(min(1.0, $share / 0.2), 4))
                ->sortDesc()
                ->all();

            $careers = Career::query()->where('is_published', true)->with(['domain', 'skills', 'interests'])->get();
            $dimensionRows = DB::table('career_dimension_weights')->get()->groupBy('career_id');
            $userSkillIds = $attempt->user->skills->pluck('id');
            $userInterestIds = $attempt->user->interests->pluck('id');
            $hasSkills = $userSkillIds->isNotEmpty();
            $hasInterests = $userInterestIds->isNotEmpty();

            $ranked = $careers->map(function (Career $career) use ($dimensionRows, $shares, $signal, $userSkillIds, $userInterestIds, $hasSkills, $hasInterests): array {
                $stored = $dimensionRows->get($career->id, collect())->pluck('weight', 'dimension')->map(fn ($v) => (float) $v)->all();
                // Dimensions a career does not list count as a low baseline,
                // not zero, so absence is a mild mismatch rather than a veto.
                $careerVector = [];
                foreach (self::DIMENSIONS as $dimension) {
                    $careerVector[$dimension] = $stored[$dimension] ?? 0.15;
                }
                $quiz = $this->quizFit($shares, $careerVector, $signal);

                $skillWeight = max(1, $career->skills->sum(fn ($skill) => $skill->pivot->weight));
                $skill = $career->skills->filter(fn ($item) => $userSkillIds->contains($item->id))->sum(fn ($item) => $item->pivot->weight) / $skillWeight * 100;
                $interestWeight = max(1, $career->interests->sum(fn ($item) => (float) $item->pivot->weight));
                $interest = $career->interests->filter(fn ($item) => $userInterestIds->contains($item->id))->sum(fn ($item) => (float) $item->pivot->weight) / $interestWeight * 100;

                $factors = ['quiz_fit' => round($quiz, 2), 'interest_match' => round($interest, 2), 'skill_match' => round($skill, 2), 'interaction_signal' => 0.0];

                // Renormalise over present factors only.
                $weighted = $quiz * 0.60;
                $weightSum = 0.60;
                if ($hasInterests) {
                    $weighted += $interest * 0.20;
                    $weightSum += 0.20;
                }
                if ($hasSkills) {
                    $weighted += $skill * 0.20;
                    $weightSum += 0.20;
                }
                $overall = $weighted / $weightSum;

                $aligned = collect($factors)->except('interaction_signal')->sortDesc()->take(2)->keys()->map(fn ($key) => str($key)->replace('_', ' ')->title())->all();

                return compact('career', 'factors', 'overall', 'aligned');
            })->sortByDesc('overall')->take(10)->values();

            $attempt->result()->create([
                'dimension_scores' => $display,
                'strongest_traits' => array_slice(array_keys($display), 0, 4),
                'recommended_domains' => $ranked->pluck('career.domain.name')->unique()->take(3)->values()->all(),
                'scoring_version' => 'v2',
            ]);
            foreach ($ranked as $index => $item) {
                $attempt->recommendations()->create([
                    'career_id' => $item['career']->id,
                    'rank' => $index + 1,
                    'overall_score' => round($item['overall'], 2),
                    'factors' => $item['factors'],
                    'explanation' => [
                        'strongest_alignment' => $item['aligned'],
                        'method' => 'Match strength from your Interest Quiz preferences, profile interests and skills. A starting point for exploration, not a verdict.',
                    ],
                ]);
            }
            $attempt->update(['status' => 'completed', 'completed_at' => now()]);

            return $attempt->fresh(['result', 'recommendations.career.domain', 'recommendations.career.skills']);
        });
    }

    /**
     * Pearson correlation between the student's dimension shares and a
     * career vector, mapped to a 5-95 match strength. A flat student
     * profile has no shape to correlate, so it returns a neutral 50 for
     * every career rather than inventing a winner.
     */
    private function quizFit(array $shares, array $careerVector, float $signal): float
    {
        $shareMean = array_sum($shares) / count($shares);
        $careerMean = array_sum($careerVector) / count($careerVector);
        $dot = $shareMagnitude = $careerMagnitude = 0.0;
        foreach (self::DIMENSIONS as $dimension) {
            $a = $shares[$dimension] - $shareMean;
            $b = $careerVector[$dimension] - $careerMean;
            $dot += $a * $b;
            $shareMagnitude += $a ** 2;
            $careerMagnitude += $b ** 2;
        }
        if ($shareMagnitude < 1e-9 || $careerMagnitude < 1e-9) {
            return 50.0;
        }
        $correlation = $dot / (sqrt($shareMagnitude) * sqrt($careerMagnitude));

        return max(5.0, min(95.0, 50 + 45 * $signal * $correlation));
    }
}
