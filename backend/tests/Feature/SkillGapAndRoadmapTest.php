<?php

namespace Tests\Feature;

use App\Models\Career;
use App\Models\CareerDomain;
use App\Models\Resource;
use App\Models\Skill;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class SkillGapAndRoadmapTest extends TestCase
{
    use RefreshDatabase;

    public function test_skill_gap_analysis_computes_readiness_and_claim_skill_updates_score(): void
    {
        $user = User::factory()->create(['role' => 'student']);
        $user->profile()->create();

        $sql = Skill::create(['name' => 'SQL', 'slug' => 'sql']);
        $python = Skill::create(['name' => 'Python', 'slug' => 'python']);
        $user->skills()->attach($sql->id, ['proficiency' => 5]);

        $career = $this->createCareerWithSkills([$sql->id => ['importance' => 'required', 'weight' => 6], $python->id => ['importance' => 'required', 'weight' => 4]]);
        Resource::create([
            'title' => 'Skills Evidence Workbook',
            'slug' => 'skills-evidence-workbook',
            'description' => 'Workbook for practical skill building.',
            'type' => 'guide',
            'audience' => 'everyone',
            'category' => 'Skill Building',
            'file_url' => 'https://example.com/workbook',
            'download_count' => 10,
            'is_published' => true,
        ]);

        $this->getJson("/api/careers/{$career->slug}/skill-gap")->assertUnauthorized();

        $this->actingAs($user, 'sanctum')
            ->getJson("/api/careers/{$career->slug}/skill-gap")
            ->assertOk()
            ->assertJsonPath('data.readiness_score', 60)
            ->assertJsonPath('data.matched_count', 1)
            ->assertJsonPath('data.missing_count', 1)
            ->assertJsonPath('data.missing_skills.0.name', 'Python')
            ->assertJsonPath('data.recommended_resources.0.title', 'Skills Evidence Workbook');

        $this->actingAs($user, 'sanctum')
            ->postJson('/api/profile/skills', [
                'skill_id' => $python->id,
                'proficiency' => 3,
                'career_slug' => $career->slug,
            ])
            ->assertOk()
            ->assertJsonPath('data.readiness_score', 92)
            ->assertJsonPath('data.missing_count', 0);
    }

    public function test_roadmap_creation_step_toggling_and_owner_isolation(): void
    {
        $owner = User::factory()->create(['role' => 'student']);
        $owner->profile()->create();
        $other = User::factory()->create(['role' => 'student']);

        $sql = Skill::create(['name' => 'SQL', 'slug' => 'sql']);
        $career = $this->createCareerWithSkills([$sql->id => ['importance' => 'required', 'weight' => 8]]);

        $created = $this->actingAs($owner, 'sanctum')
            ->postJson('/api/roadmaps', ['career_id' => $career->id, 'target_date' => '2026-12-31'])
            ->assertCreated();

        $roadmapId = $created->json('data.id');
        $steps = $created->json('data.steps');
        $this->assertNotEmpty($steps);
        $this->assertSame(0, $created->json('data.progress'));

        // Idempotent creation returns existing roadmap
        $this->actingAs($owner, 'sanctum')
            ->postJson('/api/roadmaps', ['career_id' => $career->id])
            ->assertOk()
            ->assertJsonPath('data.id', $roadmapId);

        // Other user cannot modify owner's roadmap
        $stepId = $steps[0]['id'];
        $this->actingAs($other, 'sanctum')
            ->patchJson("/api/roadmaps/{$roadmapId}/steps/{$stepId}", ['is_completed' => true])
            ->assertNotFound();

        // Add custom step and toggle all steps to completion
        $afterAdd = $this->actingAs($owner, 'sanctum')
            ->postJson("/api/roadmaps/{$roadmapId}/steps", [
                'title' => 'Complete SQL portfolio case study',
                'category' => 'custom',
            ])
            ->assertCreated();

        $allStepIds = collect($afterAdd->json('data.steps'))->pluck('id');
        foreach ($allStepIds as $id) {
            $lastResponse = $this->actingAs($owner, 'sanctum')
                ->patchJson("/api/roadmaps/{$roadmapId}/steps/{$id}", ['is_completed' => true])
                ->assertOk();
        }

        $lastResponse->assertJsonPath('data.progress', 100)->assertJsonPath('data.status', 'completed');

        // Dashboard reflects active/completed roadmap summary
        $this->actingAs($owner, 'sanctum')
            ->getJson('/api/dashboard')
            ->assertOk()
            ->assertJsonPath('data.roadmaps.0.progress', 100);
    }

    /**
     * @param  array<int, array{importance: string, weight: int}>  $skills
     */
    private function createCareerWithSkills(array $skills): Career
    {
        $domain = CareerDomain::create([
            'name' => 'Technology',
            'slug' => 'technology',
            'description' => 'Digital systems and data.',
        ]);

        $career = Career::create([
            'career_domain_id' => $domain->id,
            'title' => 'Data Analyst',
            'slug' => 'data-analyst',
            'summary' => 'Turn data into clear decisions.',
            'description' => 'Analyze trends and datasets.',
            'responsibilities' => ['Query datasets', 'Build dashboards'],
            'education_pathway' => ['Learn statistics fundamentals', 'Practice SQL reporting'],
            'education_level' => 'Bachelor degree',
            'experience_level' => 'Entry level',
            'salary_min' => 30000,
            'salary_max' => 55000,
            'currency' => 'USD',
            'salary_context' => 'Demo range.',
            'demand_level' => 'high',
            'is_published' => true,
        ]);

        $career->skills()->sync($skills);

        return $career;
    }
}
