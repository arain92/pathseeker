<?php

namespace Tests\Feature;

use App\Models\Career;
use App\Models\User;
use Database\Seeders\DemoStudentStorySeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Tests\TestCase;

class SeededAccountsAndDemoStoryTest extends TestCase
{
    use RefreshDatabase;

    public function test_secure_seeded_accounts_disables_demo_users_and_revokes_tokens(): void
    {
        $this->seed();
        $admin = User::where('email', 'admin@pathseeker.test')->firstOrFail();
        $admin->createToken('test');
        $realUser = User::factory()->create(['email' => 'real@example.com']);

        $this->artisan('app:secure-seeded-accounts')->assertSuccessful();

        $admin->refresh();
        $this->assertFalse($admin->is_active);
        $this->assertSame(0, $admin->tokens()->count());
        $this->assertTrue($realUser->refresh()->is_active);
    }

    public function test_secure_seeded_accounts_can_keep_one_demo_account_with_env_password(): void
    {
        $this->seed();
        $_ENV['DEMO_KEEP_EMAIL'] = $_SERVER['DEMO_KEEP_EMAIL'] = 'student@pathseeker.test';
        $_ENV['DEMO_ACCOUNT_PASSWORD'] = $_SERVER['DEMO_ACCOUNT_PASSWORD'] = 'kept-demo-password-for-test';
        putenv('DEMO_KEEP_EMAIL=student@pathseeker.test');
        putenv('DEMO_ACCOUNT_PASSWORD=kept-demo-password-for-test');

        try {
            $this->artisan('app:secure-seeded-accounts')->assertSuccessful();
        } finally {
            unset($_ENV['DEMO_KEEP_EMAIL'], $_SERVER['DEMO_KEEP_EMAIL']);
            putenv('DEMO_KEEP_EMAIL');
            putenv('DEMO_ACCOUNT_PASSWORD');
        }

        $student = User::where('email', 'student@pathseeker.test')->firstOrFail();
        $this->assertTrue($student->is_active);
        $this->assertTrue(Hash::check('kept-demo-password-for-test', $student->password));
        $this->assertFalse(User::where('email', 'admin@pathseeker.test')->firstOrFail()->is_active);
    }

    public function test_demo_student_story_is_coherent_and_idempotent(): void
    {
        $this->seed();
        $seeder = new DemoStudentStorySeeder;
        $seeder->run();
        $seeder->run();

        $student = User::where('email', 'student@pathseeker.test')->firstOrFail();
        $this->assertSame(1, $student->quizAttempts()->where('status', 'completed')->count());
        $this->assertGreaterThanOrEqual(3, $student->skills()->count());
        $this->assertGreaterThanOrEqual(2, $student->interests()->count());
        $this->assertSame(2, $student->bookmarks()->where('bookmarkable_type', Career::class)->count());

        $roadmap = $student->roadmaps()->with('steps')->firstOrFail();
        $this->assertSame('data-engineer', $roadmap->career->slug);
        $this->assertSame(5, $roadmap->steps->count());
        $this->assertSame(2, $roadmap->steps->where('is_completed', true)->count());
    }

    public function test_admin_dashboard_returns_int_kpis_and_registrations(): void
    {
        $admin = User::factory()->create(['role' => 'admin']);
        User::factory()->create(['role' => 'student']);

        $this->actingAs($admin, 'sanctum')->getJson('/api/admin/dashboard')
            ->assertOk()
            ->assertJsonPath('data.kpis.users', 2)
            ->assertJsonPath('data.kpis.resource_downloads', 0)
            ->assertJsonStructure(['data' => ['kpis', 'users_by_role', 'registrations', 'top_careers', 'feedback_by_type']]);
    }
}
