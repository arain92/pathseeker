<?php

namespace App\Services;

use App\Models\Career;
use App\Models\Multimedia;
use App\Models\Resource;
use App\Models\User;
use Illuminate\Support\Collection;

class SkillGapService
{
    private const PROFICIENCY_LABELS = [
        1 => 'Beginner',
        2 => 'Developing',
        3 => 'Working',
        4 => 'Advanced',
        5 => 'Expert',
    ];

    private const PROFICIENCY_MULTIPLIERS = [
        1 => 0.45,
        2 => 0.65,
        3 => 0.80,
        4 => 0.92,
        5 => 1.0,
    ];

    /**
     * Compute deterministic skill readiness and learning recommendations for a user and career.
     *
     * @return array<string, mixed>
     */
    public function analyze(User $user, Career $career): array
    {
        $user->loadMissing('skills');
        $career->loadMissing(['domain', 'skills']);

        $userSkills = $user->skills->keyBy('id');
        $matched = [];
        $missing = [];
        $totalWeight = 0.0;
        $earnedWeight = 0.0;

        foreach ($career->skills as $skill) {
            $weight = max(1, (int) ($skill->pivot->weight ?? 5));
            $importance = $skill->pivot->importance ?? 'required';
            $totalWeight += $weight;

            $owned = $userSkills->get($skill->id);
            if ($owned) {
                $level = $this->normalizeLevel($owned->pivot->proficiency ?? 2);
                $multiplier = self::PROFICIENCY_MULTIPLIERS[$level] ?? 0.65;
                $earnedWeight += $weight * $multiplier;

                $matched[] = [
                    'id' => $skill->id,
                    'name' => $skill->name,
                    'importance' => $importance,
                    'weight' => $weight,
                    'user_proficiency' => self::PROFICIENCY_LABELS[$level] ?? 'Developing',
                    'user_proficiency_level' => $level,
                ];
            } else {
                $missing[] = [
                    'id' => $skill->id,
                    'name' => $skill->name,
                    'importance' => $importance,
                    'weight' => $weight,
                ];
            }
        }

        usort($missing, function (array $a, array $b): int {
            $importanceOrder = ($a['importance'] === 'required' ? 0 : 1) <=> ($b['importance'] === 'required' ? 0 : 1);

            return $importanceOrder !== 0 ? $importanceOrder : ($b['weight'] <=> $a['weight']);
        });

        $readinessScore = $totalWeight > 0 ? (int) round(($earnedWeight / $totalWeight) * 100) : 100;
        $roadmapId = $user->roadmaps()->where('career_id', $career->id)->value('id');

        return [
            'career_id' => $career->id,
            'career_slug' => $career->slug,
            'career_title' => $career->title,
            'readiness_score' => min(100, max(0, $readinessScore)),
            'total_skills' => $career->skills->count(),
            'matched_count' => count($matched),
            'missing_count' => count($missing),
            'matched_skills' => $matched,
            'missing_skills' => $missing,
            'roadmap_id' => $roadmapId,
            'recommended_resources' => $this->recommendedResources($missing),
            'recommended_multimedia' => $this->recommendedMultimedia($career, $missing),
        ];
    }

    private function normalizeLevel(mixed $raw): int
    {
        if (is_numeric($raw)) {
            return min(5, max(1, (int) $raw));
        }

        return match (strtolower((string) $raw)) {
            'expert' => 5,
            'advanced' => 4,
            'working', 'intermediate' => 3,
            'developing' => 2,
            default => 1,
        };
    }

    /**
     * @param  array<int, array<string, mixed>>  $missing
     * @return Collection<int, array<string, mixed>>
     */
    private function recommendedResources(array $missing): Collection
    {
        $categories = count($missing) > 0
            ? ['Skill Building', 'Career Planning', 'Interview']
            : ['Interview', 'Professional Growth', 'Career Planning'];

        $resources = Resource::query()
            ->where('is_published', true)
            ->whereIn('category', $categories)
            ->orderByDesc('download_count')
            ->limit(3)
            ->get(['id', 'title', 'slug', 'type', 'category', 'audience']);

        if ($resources->isEmpty()) {
            $resources = Resource::query()
                ->where('is_published', true)
                ->latest('id')
                ->limit(3)
                ->get(['id', 'title', 'slug', 'type', 'category', 'audience']);
        }

        return $resources->map(fn (Resource $resource) => [
            'id' => $resource->id,
            'title' => $resource->title,
            'slug' => $resource->slug,
            'type' => $resource->type,
            'category' => $resource->category,
        ])->values();
    }

    /**
     * @param  array<int, array<string, mixed>>  $missing
     * @return Collection<int, array<string, mixed>>
     */
    private function recommendedMultimedia(Career $career, array $missing): Collection
    {
        $linked = $career->multimedia()
            ->where('is_published', true)
            ->limit(3)
            ->get(['multimedia.id', 'title', 'slug', 'type', 'category', 'duration_seconds']);

        if ($linked->isEmpty()) {
            $categories = count($missing) > 0 ? ['Skill Building', 'Career Planning'] : ['Career Stories', 'Career Planning'];
            $linked = Multimedia::query()
                ->where('is_published', true)
                ->whereIn('category', $categories)
                ->orderByDesc('view_count')
                ->limit(3)
                ->get(['id', 'title', 'slug', 'type', 'category', 'duration_seconds']);
        }

        return $linked->map(fn (Multimedia $item) => [
            'id' => $item->id,
            'title' => $item->title,
            'slug' => $item->slug,
            'type' => $item->type,
            'category' => $item->category,
            'duration_seconds' => $item->duration_seconds,
        ])->values();
    }
}
