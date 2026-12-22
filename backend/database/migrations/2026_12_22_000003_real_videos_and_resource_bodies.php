<?php

use Database\Seeders\ContentLibrarySeeder;
use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

/**
 * Real videos + real resource content for production.
 *
 * Owner testing found multimedia had no playable videos (play icons led
 * to guided-reading text) and every resource "Open" link pointed at the
 * same placeholder external page. ContentLibrarySeeder now installs:
 *  - 12 verified, embeddable YouTube videos whose titles match each
 *    multimedia item (type=video, youtube-nocookie embed URL, real
 *    thumbnail), replacing generic BLS/O*NET homepage links;
 *  - full in-app body content for all 15 resources (resources.body),
 *    rendered on the resource page with client-side download/print,
 *    replacing placeholder file links.
 *
 * Rows refresh by slug; user data (accounts, saves, ratings) untouched.
 */
return new class extends Migration
{
    public function up(): void
    {
        if (! Schema::hasColumn('resources', 'body')) {
            Schema::table('resources', function (Blueprint $table) {
                $table->json('body')->nullable()->after('contents');
            });
        }

        if (DB::table('careers')->count() === 0) {
            return;
        }

        (new ContentLibrarySeeder)->run();
    }

    public function down(): void
    {
        if (Schema::hasColumn('resources', 'body')) {
            Schema::table('resources', function (Blueprint $table) {
                $table->dropColumn('body');
            });
        }
    }
};
