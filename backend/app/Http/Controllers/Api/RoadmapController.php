<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Career;
use App\Models\CareerRoadmap;
use App\Models\RoadmapStep;
use App\Services\SkillGapService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class RoadmapController extends Controller
{
    public function __construct(private readonly SkillGapService $skillGapService) {}

    public function index(Request $request): JsonResponse
    {
        $user = $request->user()->load('skills');
        $roadmaps = $user->roadmaps()
            ->with(['career.domain', 'career.skills', 'steps'])
            ->latest('updated_at')
            ->get()
            ->map(fn (CareerRoadmap $roadmap) => $this->formatRoadmap($roadmap, $user));

        return response()->json([
            'success' => true,
            'message' => 'Career roadmaps retrieved.',
            'data' => $roadmaps,
        ]);
    }

    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'career_id' => ['required', 'integer', 'exists:careers,id'],
            'target_date' => ['nullable', 'date'],
        ]);

        $career = Career::query()
            ->with(['domain', 'skills'])
            ->whereKey($validated['career_id'])
            ->where('is_published', true)
            ->firstOrFail();

        $user = $request->user()->load('skills');
        $existing = CareerRoadmap::query()
            ->with(['career.domain', 'career.skills', 'steps'])
            ->where('user_id', $user->id)
            ->where('career_id', $career->id)
            ->first();

        if ($existing) {
            return response()->json([
                'success' => true,
                'message' => 'Career roadmap already active.',
                'data' => $this->formatRoadmap($existing, $user),
            ]);
        }

        $roadmap = DB::transaction(function () use ($user, $career, $validated): CareerRoadmap {
            $roadmap = CareerRoadmap::create([
                'user_id' => $user->id,
                'career_id' => $career->id,
                'target_date' => $validated['target_date'] ?? null,
                'status' => 'active',
            ]);

            $analysis = $this->skillGapService->analyze($user, $career);
            $steps = [];
            $order = 1;

            foreach (array_slice($analysis['missing_skills'], 0, 6) as $skill) {
                $steps[] = [
                    'title' => "Build capability in {$skill['name']}",
                    'category' => 'skill',
                    'description' => ucfirst($skill['importance']).' skill for '.$career->title.'. Practice and add it to your Career Passport.',
                    'sort_order' => $order++,
                ];
            }

            foreach ((array) ($career->education_pathway ?? []) as $stage) {
                $steps[] = [
                    'title' => $stage,
                    'category' => 'education',
                    'description' => "Core preparation stage from the {$career->title} pathway.",
                    'sort_order' => $order++,
                ];
            }

            $steps[] = [
                'title' => "Complete a practical {$career->title} portfolio project",
                'category' => 'milestone',
                'description' => 'Turn your skills into tangible evidence you can show employers or mentors.',
                'sort_order' => $order++,
            ];
            $steps[] = [
                'title' => "Prepare resume & interview stories for {$career->title}",
                'category' => 'milestone',
                'description' => 'Align your Career Passport summary and practice domain-specific interview questions.',
                'sort_order' => $order++,
            ];

            $roadmap->steps()->createMany($steps);

            return $roadmap->load(['career.domain', 'career.skills', 'steps']);
        });

        return response()->json([
            'success' => true,
            'message' => 'Career roadmap created.',
            'data' => $this->formatRoadmap($roadmap, $user),
        ], 201);
    }

    public function update(Request $request, CareerRoadmap $roadmap): JsonResponse
    {
        $this->ensureOwner($request, $roadmap);

        $validated = $request->validate([
            'target_date' => ['nullable', 'date'],
        ]);

        $roadmap->update(['target_date' => $validated['target_date'] ?? null]);
        $roadmap->load(['career.domain', 'career.skills', 'steps']);

        return response()->json([
            'success' => true,
            'message' => 'Career roadmap updated.',
            'data' => $this->formatRoadmap($roadmap, $request->user()),
        ]);
    }

    public function destroy(Request $request, CareerRoadmap $roadmap): JsonResponse
    {
        $this->ensureOwner($request, $roadmap);
        $roadmap->delete();

        return response()->json([
            'success' => true,
            'message' => 'Career roadmap removed.',
            'data' => null,
        ]);
    }

    public function storeStep(Request $request, CareerRoadmap $roadmap): JsonResponse
    {
        $this->ensureOwner($request, $roadmap);

        $validated = $request->validate([
            'title' => ['required', 'string', 'max:180'],
            'category' => ['nullable', 'in:skill,education,milestone,custom'],
            'description' => ['nullable', 'string', 'max:500'],
        ]);

        $nextOrder = ((int) $roadmap->steps()->max('sort_order')) + 1;

        $roadmap->steps()->create([
            'title' => trim($validated['title']),
            'category' => $validated['category'] ?? 'custom',
            'description' => isset($validated['description']) ? trim($validated['description']) : null,
            'sort_order' => $nextOrder,
            'is_completed' => false,
        ]);

        $roadmap->refreshCompletionStatus();
        $roadmap->load(['career.domain', 'career.skills', 'steps']);

        return response()->json([
            'success' => true,
            'message' => 'Milestone added to roadmap.',
            'data' => $this->formatRoadmap($roadmap, $request->user()),
        ], 201);
    }

    public function toggleStep(Request $request, CareerRoadmap $roadmap, RoadmapStep $step): JsonResponse
    {
        $this->ensureOwner($request, $roadmap);
        if ($step->career_roadmap_id !== $roadmap->id) {
            abort(404);
        }

        $validated = $request->validate([
            'is_completed' => ['nullable', 'boolean'],
        ]);

        $completed = array_key_exists('is_completed', $validated)
            ? (bool) $validated['is_completed']
            : ! $step->is_completed;

        $step->update([
            'is_completed' => $completed,
            'completed_at' => $completed ? now() : null,
        ]);

        $roadmap->refreshCompletionStatus();
        $roadmap->load(['career.domain', 'career.skills', 'steps']);

        return response()->json([
            'success' => true,
            'message' => $completed ? 'Milestone completed.' : 'Milestone marked active.',
            'data' => $this->formatRoadmap($roadmap, $request->user()),
        ]);
    }

    public function destroyStep(Request $request, CareerRoadmap $roadmap, RoadmapStep $step): JsonResponse
    {
        $this->ensureOwner($request, $roadmap);
        if ($step->career_roadmap_id !== $roadmap->id) {
            abort(404);
        }

        $step->delete();
        $roadmap->refreshCompletionStatus();
        $roadmap->load(['career.domain', 'career.skills', 'steps']);

        return response()->json([
            'success' => true,
            'message' => 'Milestone removed.',
            'data' => $this->formatRoadmap($roadmap, $request->user()),
        ]);
    }

    private function ensureOwner(Request $request, CareerRoadmap $roadmap): void
    {
        if ($roadmap->user_id !== $request->user()->id) {
            abort(404);
        }
    }

    /**
     * @return array<string, mixed>
     */
    private function formatRoadmap(CareerRoadmap $roadmap, $user): array
    {
        $steps = $roadmap->steps;
        $totalSteps = $steps->count();
        $completedSteps = $steps->where('is_completed', true)->count();
        $analysis = $this->skillGapService->analyze($user, $roadmap->career);

        return [
            'id' => $roadmap->id,
            'status' => $roadmap->status,
            'target_date' => $roadmap->target_date?->format('Y-m-d'),
            'progress' => $roadmap->progressPercentage(),
            'completed_steps' => $completedSteps,
            'total_steps' => $totalSteps,
            'readiness_score' => $analysis['readiness_score'],
            'missing_skills_count' => $analysis['missing_count'],
            'updated_at' => $roadmap->updated_at,
            'career' => [
                'id' => $roadmap->career->id,
                'title' => $roadmap->career->title,
                'slug' => $roadmap->career->slug,
                'domain' => [
                    'id' => $roadmap->career->domain->id,
                    'name' => $roadmap->career->domain->name,
                    'slug' => $roadmap->career->domain->slug,
                ],
            ],
            'steps' => $steps->map(fn (RoadmapStep $step) => [
                'id' => $step->id,
                'title' => $step->title,
                'category' => $step->category,
                'description' => $step->description,
                'sort_order' => $step->sort_order,
                'is_completed' => $step->is_completed,
                'completed_at' => $step->completed_at,
            ])->values(),
        ];
    }
}
