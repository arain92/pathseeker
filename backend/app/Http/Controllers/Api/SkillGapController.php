<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Career;
use App\Services\SkillGapService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class SkillGapController extends Controller
{
    public function __construct(private readonly SkillGapService $skillGapService) {}

    public function show(Request $request, string $slug): JsonResponse
    {
        $career = Career::query()
            ->with(['domain', 'skills'])
            ->where('slug', $slug)
            ->where('is_published', true)
            ->firstOrFail();

        return response()->json([
            'success' => true,
            'message' => 'Skill gap analysis computed.',
            'data' => $this->skillGapService->analyze($request->user(), $career),
        ]);
    }

    public function claimSkill(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'skill_id' => ['required', 'integer', 'exists:skills,id'],
            'proficiency' => ['nullable', 'integer', 'between:1,5'],
            'career_slug' => ['nullable', 'string', 'max:170'],
        ]);

        $user = $request->user();
        $proficiency = (int) ($validated['proficiency'] ?? 2);
        $user->skills()->syncWithoutDetaching([
            $validated['skill_id'] => ['proficiency' => $proficiency],
        ]);

        $analysis = null;
        if (! empty($validated['career_slug'])) {
            $career = Career::query()
                ->with(['domain', 'skills'])
                ->where('slug', $validated['career_slug'])
                ->where('is_published', true)
                ->first();
            if ($career) {
                $analysis = $this->skillGapService->analyze($user->fresh(), $career);
            }
        }

        return response()->json([
            'success' => true,
            'message' => 'Skill added to your Career Passport.',
            'data' => $analysis,
        ]);
    }
}
