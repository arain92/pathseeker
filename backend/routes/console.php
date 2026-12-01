<?php

use App\Models\User;
use Illuminate\Foundation\Inspiring;
use Illuminate\Support\Facades\Artisan;

Artisan::command('inspire', function () {
    $this->comment(Inspiring::quote());
})->purpose('Display an inspiring quote');

Artisan::command('app:bootstrap-db', function () {
    $this->call('migrate', ['--force' => true]);

    if (User::count() === 0) {
        $this->call('db:seed', ['--force' => true]);
    }
})->purpose('Run migrations and seed demo data when database is empty');
