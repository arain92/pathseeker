<?php

use App\Models\User;
use Database\Seeders\DemoStudentStorySeeder;
use Illuminate\Foundation\Inspiring;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Str;

Artisan::command('inspire', function () {
    $this->comment(Inspiring::quote());
})->purpose('Display an inspiring quote');

/**
 * Secure the seeded demo accounts (@pathseeker.test).
 *
 * Their original password was hardcoded in the public frontend and must be
 * treated as compromised. This disables every seeded account, replaces its
 * password with a random one and revokes its API tokens.
 *
 * Optional: set DEMO_KEEP_EMAIL to one seeded email (e.g. the Student demo
 * account for a teacher demo) together with DEMO_ACCOUNT_PASSWORD; that one
 * account stays active with the env-provided password instead.
 */
Artisan::command('app:secure-seeded-accounts', function () {
    $keepEmail = env('DEMO_KEEP_EMAIL');
    $keepPassword = env('DEMO_ACCOUNT_PASSWORD');

    User::where('email', 'like', '%@pathseeker.test')->each(function (User $user) use ($keepEmail, $keepPassword) {
        if ($keepEmail && $user->email === $keepEmail && $keepPassword) {
            $user->forceFill(['password' => $keepPassword, 'is_active' => true])->save();
            $this->info("Kept demo account {$user->email} active with the env-provided password.");
        } else {
            $user->forceFill(['password' => Str::random(64), 'is_active' => false])->save();
            $this->info("Disabled seeded account {$user->email} and rotated its password.");
        }
        $user->tokens()->delete();
    });
})->purpose('Disable seeded demo accounts and rotate their compromised password');

/**
 * Promote one existing account to admin.
 *
 * Sign-up can only create student/graduate/professional accounts, and the
 * seeded admin is disabled for security, so the owner promotes their own
 * registered account by setting ADMIN_PROMOTE_EMAIL in the environment
 * (e.g. Railway variables). Only an already-registered user is promoted;
 * no account is created and no password is touched. Seeded demo accounts
 * (@pathseeker.test) are refused. Idempotent and a no-op when the env var
 * is unset or no user matches.
 */
Artisan::command('app:promote-admin', function () {
    $email = trim((string) env('ADMIN_PROMOTE_EMAIL', ''));

    if ($email === '') {
        return;
    }

    if (Str::endsWith(Str::lower($email), '@pathseeker.test')) {
        $this->warn("Refusing to promote seeded demo account {$email}.");

        return;
    }

    $user = User::whereRaw('LOWER(email) = ?', [Str::lower($email)])->first();

    if (! $user) {
        $this->warn("No user found for ADMIN_PROMOTE_EMAIL {$email}; nothing promoted.");

        return;
    }

    $user->forceFill(['role' => 'admin', 'is_active' => true])->save();
    $this->info("Promoted admin: {$user->email}");
})->purpose('Promote the existing user named by ADMIN_PROMOTE_EMAIL to admin');

Artisan::command('app:bootstrap-db', function () {
    $this->call('migrate', ['--force' => true]);

    if (User::count() === 0) {
        $this->call('db:seed', ['--force' => true]);
    }

    // Fill-missing only, touches nothing but the seeded Student demo
    // account, and is a no-op when that account does not exist.
    $this->call('db:seed', ['--class' => DemoStudentStorySeeder::class, '--force' => true]);

    // Opt-in: set SECURE_SEEDED_ACCOUNTS=true in the environment (e.g.
    // Railway variables) to disable/rotate the seeded demo accounts on
    // deploy. See app:secure-seeded-accounts above.
    if (filter_var(env('SECURE_SEEDED_ACCOUNTS', false), FILTER_VALIDATE_BOOLEAN)) {
        $this->call('app:secure-seeded-accounts');
    }

    // Opt-in: set ADMIN_PROMOTE_EMAIL to the owner's registered email to
    // promote that existing account to admin on deploy. No-op when unset.
    $this->call('app:promote-admin');
})->purpose('Run migrations and seed demo data when database is empty');
