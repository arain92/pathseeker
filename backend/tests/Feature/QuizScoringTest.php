<?php

namespace Tests\Feature;

use App\Models\Career;
use App\Models\QuizAttempt;
use App\Models\QuizQuestion;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use App\Models\Resource;
use Illuminate\Support\Facades\DB;
use Tests\TestCase;

class QuizScoringTest extends TestCase
{
    use RefreshDatabase;

    /**
     * Answer every active question, preferring options whose primary
     * dimension is in $preferred (falling back to the first option).
     */
    private function completeQuiz(User $user, array $preferred = []): array
    {
        $attemptId = $this->actingAs($user, 'sanctum')->postJson('/api/quiz/attempts')->assertCreated()->json('data.id');
        foreach (QuizQuestion::with('options')->where('is_active', true)->orderBy('sort_order')->get() as $question) {
            $option = $question->options->first(function ($option) use ($preferred) {
                $weights = (array) $option->dimension_weights;
                $primary = array_search(max($weights), $weights, true);

                return in_array($primary, $preferred, true);
            }) ?? $question->options->first();
            $this->actingAs($user, 'sanctum')->putJson("/api/quiz/attempts/{$attemptId}/answer", [
                'question_id' => $question->id,
                'option_id' => $option->id,
            ])->assertOk();
        }

        return $this->actingAs($user, 'sanctum')->postJson("/api/quiz/attempts/{$attemptId}/complete")
            ->assertOk()->json('data');
    }

    private function freshUser(): User
    {
        return User::factory()->create(['role' => 'student']);
    }

    public function test_quiz_has_thirty_scenario_questions_with_balanced_dimensions(): void
    {
        $this->seed();
        $questions = QuizQuestion::with('options')->where('is_active', true)->get();
        $this->assertCount(30, $questions);

        $primary = [];
        foreach ($questions as $question) {
            $this->assertSame('scenario', $question->type);
            $this->assertCount(4, $question->options);
            foreach ($question->options as $option) {
                $weights = (array) $option->dimension_weights;
                $this->assertNotEmpty($weights);
                $top = array_search(max($weights), $weights, true);
                $primary[$top] = ($primary[$top] ?? 0) + 1;
            }
        }
        $this->assertCount(10, $primary);
        foreach ($primary as $dimension => $count) {
            $this->assertGreaterThanOrEqual(10, $count, "{$dimension} under-represented");
            $this->assertLessThanOrEqual(14, $count, "{$dimension} over-represented");
        }
    }

    public function test_complete_attempt_creates_transparent_result_snapshot(): void
    {
        $this->seed();
        $user = User::where('role', 'student')->firstOrFail();
        $data = $this->completeQuiz($user, ['technical', 'analytical']);

        $this->assertSame('completed', $data['status']);
        $this->assertSame('v2', $data['result']['scoring_version']);
        $this->assertCount(10, $data['recommendations']);
        $this->assertSame(0, $data['recommendations'][0]['factors']['interaction_signal']);
        $this->assertDatabaseCount('quiz_results', 1);
        $this->assertDatabaseCount('career_recommendations', 10);
    }

    public function test_spiky_technical_profile_recommends_technology_with_strong_match(): void
    {
        $this->seed();
        $data = $this->completeQuiz($this->freshUser(), ['technical', 'analytical']);

        $this->assertContains($data['recommendations'][0]['career']['domain']['name'], ['Technology', 'Engineering']);
        $topDomains = array_column(array_column(array_slice($data['recommendations'], 0, 5), 'career'), 'domain');
        $this->assertGreaterThanOrEqual(2, count(array_filter($topDomains, fn ($d) => $d['name'] === 'Technology')));
        // New user, no profile skills/interests: top match must read as a
        // strong match, not the old ~40%.
        $this->assertGreaterThanOrEqual(75, $data['recommendations'][0]['overall_score']);
        $this->assertLessThanOrEqual(95, $data['recommendations'][0]['overall_score']);
    }

    public function test_caring_profile_recommends_people_centred_domain(): void
    {
        $this->seed();
        $data = $this->completeQuiz($this->freshUser(), ['social', 'communication']);

        $this->assertContains(
            $data['recommendations'][0]['career']['domain']['name'],
            ['Healthcare', 'Education', 'Public Service'],
        );
        $this->assertGreaterThanOrEqual(70, $data['recommendations'][0]['overall_score']);
    }

    public function test_flat_profile_does_not_produce_a_confident_winner(): void
    {
        $this->seed();
        // Rotate through option positions so preferences stay near-flat.
        $user = $this->freshUser();
        $attemptId = $this->actingAs($user, 'sanctum')->postJson('/api/quiz/attempts')->assertCreated()->json('data.id');
        foreach (QuizQuestion::with('options')->where('is_active', true)->orderBy('sort_order')->get() as $i => $question) {
            $this->actingAs($user, 'sanctum')->putJson("/api/quiz/attempts/{$attemptId}/answer", [
                'question_id' => $question->id,
                'option_id' => $question->options[$i % 4]->id,
            ])->assertOk();
        }
        $data = $this->actingAs($user, 'sanctum')->postJson("/api/quiz/attempts/{$attemptId}/complete")->assertOk()->json('data');

        $scores = array_column($data['recommendations'], 'overall_score');
        $this->assertLessThan(75, max($scores), 'flat profile must not show a confident top match');
    }

    public function test_careers_within_a_domain_have_distinct_vectors_and_scores(): void
    {
        $this->seed();
        $vectors = DB::table('career_dimension_weights')->get()->groupBy('career_id')
            ->map(fn ($rows) => $rows->pluck('weight', 'dimension')->sortKeys()->toJson());
        $this->assertSame(40, $vectors->count());
        $this->assertSame(40, $vectors->unique()->count(), 'every career needs its own dimension vector');

        $data = $this->completeQuiz($this->freshUser(), ['technical', 'analytical']);
        $techScores = collect($data['recommendations'])
            ->filter(fn ($r) => $r['career']['domain']['name'] === 'Technology')
            ->pluck('overall_score');
        $this->assertGreaterThan(1, $techScores->unique()->count(), 'within-domain scores must differ');
    }

    public function test_career_catalogue_content_is_unique_per_career(): void
    {
        $this->seed();
        $careers = Career::all();
        $this->assertCount(40, $careers);
        $this->assertSame(40, $careers->pluck('summary')->unique()->count());
        $this->assertSame(40, $careers->pluck('description')->unique()->count());
        foreach ($careers as $career) {
            $this->assertGreaterThan($career->salary_min, $career->salary_max);
            $this->assertNotSame(28000, $career->salary_max - $career->salary_min);
        }
        $cyber = Career::where('slug', 'cybersecurity-analyst')->with('skills')->firstOrFail();
        $required = $cyber->skills->filter(fn ($s) => $s->pivot->importance === 'required')->pluck('name');
        $this->assertContains('Networking', $required);
        $this->assertContains('Incident Response', $required);
        $this->assertNotContains('SQL', $required);
    }

    public function test_incomplete_and_foreign_attempts_are_rejected(): void
    {
        $this->seed();
        $owner = User::where('role', 'student')->firstOrFail();
        $other = User::where('role', 'graduate')->firstOrFail();
        $attempt = QuizAttempt::create(['user_id' => $owner->id, 'status' => 'in_progress', 'started_at' => now()]);

        $this->actingAs($owner, 'sanctum')->postJson("/api/quiz/attempts/{$attempt->id}/complete")->assertUnprocessable();
        $this->actingAs($other, 'sanctum')->getJson("/api/quiz/attempts/{$attempt->id}/result")->assertForbidden();
    }

    public function test_production_refresh_migration_retires_old_questions_and_keeps_history(): void
    {
        $this->seed();
        $user = $this->freshUser();
        // Simulate production state from the old Likert quiz.
        $old = QuizQuestion::create(['prompt' => 'I enjoy breaking a complicated problem into smaller, testable parts.', 'section' => 'Analytical', 'type' => 'likert', 'sort_order' => 99, 'is_active' => true]);
        $oldOption = $old->options()->create(['label' => 'Strongly agree', 'value' => '5', 'dimension_weights' => ['analytical' => 5], 'sort_order' => 5]);
        $attempt = QuizAttempt::create(['user_id' => $user->id, 'status' => 'completed', 'started_at' => now(), 'completed_at' => now()]);
        $attempt->answers()->create(['quiz_question_id' => $old->id, 'quiz_option_id' => $oldOption->id]);
        Resource::query()->update(['download_count' => 999]);

        $migration = require database_path('migrations/2026_12_22_000002_interest_quiz_and_catalogue_refresh.php');
        $migration->up();

        $this->assertEmpty($old->fresh()->is_active);
        $this->assertSame(30, QuizQuestion::where('is_active', true)->count());
        $this->assertDatabaseHas('quiz_answers', ['quiz_attempt_id' => $attempt->id, 'quiz_question_id' => $old->id]);
        $this->assertLessThan(100, Resource::max('download_count'));
    }
}
