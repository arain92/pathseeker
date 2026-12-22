<?php

namespace Database\Seeders;

use App\Models\Bookmark;
use App\Models\Career;
use App\Models\CareerRoadmap;
use App\Models\Interest;
use App\Models\QuizQuestion;
use App\Models\Skill;
use App\Models\User;
use Illuminate\Database\Seeder;

/**
 * Makes the seeded Student account's story coherent for demos:
 * completed quiz with recommendations, saved careers, a started roadmap,
 * and skills/interests so profile counters agree with each other.
 *
 * Idempotent and fill-missing only: it touches nothing but the seeded
 * student@pathseeker.test account, never overwrites an existing completed
 * quiz attempt, roadmap or bookmark, and is a no-op when the demo account
 * does not exist. Safe to run on every deploy via app:bootstrap-db.
 */
class DemoStudentStorySeeder extends Seeder
{
    public function run(): void
    {
        $student = User::where('email', 'student@pathseeker.test')->first();
        if (! $student) {
            return;
        }

        $this->seedSkillsAndInterests($student);
        $this->seedQuizStory($student);
        $this->seedSavedCareers($student);
        $this->seedRoadmap($student);
    }

    private function seedSkillsAndInterests(User $student): void
    {
        $skills = Skill::whereIn('name', ['SQL', 'Python', 'Data Analysis', 'Analytical Thinking', 'Communication'])->get();
        $student->skills()->syncWithoutDetaching(
            $skills->mapWithKeys(fn (Skill $skill) => [$skill->id => ['proficiency' => 3]])->all()
        );

        $interests = Interest::whereIn('name', ['Building Technology', 'Research and Investigation', 'Business Strategy'])->get();
        $student->interests()->syncWithoutDetaching(
            $interests->mapWithKeys(fn (Interest $interest) => [$interest->id => ['strength' => 4]])->all()
        );
    }

    private function seedQuizStory(User $student): void
    {
        if ($student->quizAttempts()->where('status', 'completed')->exists()) {
            return;
        }

        $attempt = $student->quizAttempts()->create([
            'status' => 'completed',
            'started_at' => now()->subDays(6),
            'completed_at' => now()->subDays(6)->addMinutes(9),
        ]);

        // Answer every active question; analytical/technical lean high so
        // the recommendations below match the answers.
        $highDimensions = ['analytical', 'technical', 'research'];
        foreach (QuizQuestion::where('is_active', true)->with('options')->get() as $question) {
            $dimension = strtolower($question->section);
            $value = in_array($dimension, $highDimensions, true) ? '5' : '4';
            $option = $question->options->firstWhere('value', $value) ?? $question->options->first();
            if ($option) {
                $attempt->answers()->create([
                    'quiz_question_id' => $question->id,
                    'quiz_option_id' => $option->id,
                ]);
            }
        }

        $attempt->result()->create([
            'dimension_scores' => [
                'analytical' => 0.92, 'technical' => 0.88, 'research' => 0.76,
                'organization' => 0.68, 'communication' => 0.64, 'creative' => 0.58,
                'practical' => 0.62, 'leadership' => 0.55, 'social' => 0.52,
                'entrepreneurship' => 0.49,
            ],
            'strongest_traits' => ['analytical', 'technical', 'research', 'organization'],
            'recommended_domains' => ['Technology', 'Finance', 'Science'],
            'scoring_version' => 'v1',
        ]);

        $recommendations = [
            ['data-engineer', 86.0],
            ['software-engineer', 82.0],
            ['cloud-engineer', 79.0],
            ['business-analyst', 74.0],
            ['cybersecurity-analyst', 71.0],
        ];
        foreach ($recommendations as $index => [$slug, $score]) {
            $career = Career::where('slug', $slug)->first();
            if (! $career) {
                continue;
            }
            $attempt->recommendations()->create([
                'career_id' => $career->id,
                'rank' => $index + 1,
                'overall_score' => $score,
                'factors' => ['quiz' => 0.86, 'interests' => 0.8, 'skills' => 0.72],
                'explanation' => [
                    'strongest_alignment' => ['analytical', 'technical'],
                    'method' => 'Deterministic weighted similarity; no external AI service used.',
                ],
            ]);
        }
    }

    private function seedSavedCareers(User $student): void
    {
        foreach (['data-engineer' => 'Top quiz match — compare with Software Engineer before deciding.', 'cloud-engineer' => 'Strong second option; check certification path.'] as $slug => $note) {
            $career = Career::where('slug', $slug)->first();
            if (! $career) {
                continue;
            }
            Bookmark::firstOrCreate(
                ['user_id' => $student->id, 'bookmarkable_type' => Career::class, 'bookmarkable_id' => $career->id],
                ['note' => $note]
            );
        }
    }

    private function seedRoadmap(User $student): void
    {
        $career = Career::where('slug', 'data-engineer')->first();
        if (! $career) {
            return;
        }

        $roadmap = CareerRoadmap::firstOrCreate(
            ['user_id' => $student->id, 'career_id' => $career->id],
            ['status' => 'active', 'target_date' => now()->addMonths(6)->toDateString()]
        );

        if ($roadmap->steps()->exists()) {
            return;
        }

        $steps = [
            ['Strengthen SQL fundamentals', 'skill', 'Joins, window functions and query optimisation practice.', true],
            ['Build a Python ETL mini-project', 'project', 'Extract public data, clean it with Pandas, load into a database.', true],
            ['Learn data modelling basics', 'skill', 'Star schema, normalisation and warehouse concepts.', false],
            ['Practice with a cloud data warehouse', 'project', 'Load the ETL project output into a free-tier warehouse.', false],
            ['Prepare portfolio and apply for internships', 'career', 'Document projects and apply to data internships.', false],
        ];
        foreach ($steps as $index => [$title, $category, $description, $completed]) {
            $roadmap->steps()->create([
                'title' => $title,
                'category' => $category,
                'description' => $description,
                'sort_order' => $index + 1,
                'is_completed' => $completed,
                'completed_at' => $completed ? now()->subDays(10 - $index * 3) : null,
            ]);
        }
    }
}
