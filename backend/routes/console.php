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
})->purpose('Run migrations and seed demo data when database is empty');
