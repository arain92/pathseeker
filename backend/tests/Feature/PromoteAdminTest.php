<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class PromoteAdminTest extends TestCase
{
    use RefreshDatabase;

    protected function tearDown(): void
    {
        unset($_ENV['ADMIN_PROMOTE_EMAIL'], $_SERVER['ADMIN_PROMOTE_EMAIL']);
        putenv('ADMIN_PROMOTE_EMAIL');

        parent::tearDown();
    }

    private function setPromoteEmail(?string $email): void
    {
        if ($email === null) {
            unset($_ENV['ADMIN_PROMOTE_EMAIL'], $_SERVER['ADMIN_PROMOTE_EMAIL']);
            putenv('ADMIN_PROMOTE_EMAIL');

            return;
        }

        $_ENV['ADMIN_PROMOTE_EMAIL'] = $_SERVER['ADMIN_PROMOTE_EMAIL'] = $email;
        putenv("ADMIN_PROMOTE_EMAIL={$email}");
    }

    public function test_promotes_existing_user_case_insensitively_and_idempotently(): void
    {
        $user = User::factory()->create([
            'email' => 'owner@example.com',
            'role' => 'student',
            'is_active' => false,
        ]);
        $password = $user->password;
        $this->setPromoteEmail('Owner@Example.COM');

        $this->artisan('app:promote-admin')
            ->expectsOutput('Promoted admin: owner@example.com')
            ->assertSuccessful();
        $this->artisan('app:promote-admin')->assertSuccessful();

        $user->refresh();
        $this->assertSame('admin', $user->role);
        $this->assertTrue($user->is_active);
        $this->assertSame($password, $user->password);
    }

    public function test_no_promotion_when_env_unset(): void
    {
        $user = User::factory()->create(['email' => 'owner@example.com', 'role' => 'student']);
        $this->setPromoteEmail(null);

        $this->artisan('app:promote-admin')->assertSuccessful();

        $this->assertSame('student', $user->refresh()->role);
    }

    public function test_unknown_email_is_no_op_and_creates_nobody(): void
    {
        $user = User::factory()->create(['email' => 'someone@example.com', 'role' => 'student']);
        $this->setPromoteEmail('missing@example.com');

        $this->artisan('app:promote-admin')->assertSuccessful();

        $this->assertSame('student', $user->refresh()->role);
        $this->assertSame(1, User::count());
    }

    public function test_seeded_demo_account_is_refused(): void
    {
        $user = User::factory()->create([
            'email' => 'admin@pathseeker.test',
            'role' => 'student',
            'is_active' => false,
        ]);
        $this->setPromoteEmail('admin@pathseeker.test');

        $this->artisan('app:promote-admin')->assertSuccessful();

        $user->refresh();
        $this->assertSame('student', $user->role);
        $this->assertFalse($user->is_active);
    }
}
