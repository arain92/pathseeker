<?php

use Database\Seeders\CareerBankSeeder;
use Database\Seeders\ContentLibrarySeeder;
use Database\Seeders\QuizSeeder;
use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

/**
 * Interest Quiz redesign + catalogue honesty refresh for production.
 *
 * Seeders only run on an empty database (see app:bootstrap-db), so this
 * migration re-runs the catalogue seeders against the live database:
 *
 *  - QuizSeeder installs the 30 scenario questions and deactivates the
 *    old Likert set (is_active = false). Old questions/options are never
 *    deleted, so existing attempts, answers and results keep their
 *    history; retakes use the new questions. It also writes each
 *    career's own dimension vector.
 *  - CareerBankSeeder refreshes the 40 career profiles (unique
 *    descriptions, responsibilities, skills, salaries, demand) matched
 *    by slug. The catalogue is not user data; accounts, bookmarks,
 *    roadmaps and saved paths are untouched.
 *  - ContentLibrarySeeder fixes resource types/tags, resets download
 *    and view counters to small varied values, converts multimedia to
 *    honest guided reading (no mismatched embeds), and rewrites the
 *    stories as clearly labelled example journeys.
 *
 * Also adds resources.contents (what is inside a resource) so the
 * preview panel can show real content instead of a blank iframe.
 */
return new class extends Migration
{
    public function up(): void
    {
        if (! Schema::hasColumn('resources', 'contents')) {
            Schema::table('resources', function (Blueprint $table) {
                $table->json('contents')->nullable()->after('description');
            });
        }

        // Fresh installs get the new catalogue from db:seed; only an
        // existing catalogue (production) needs refreshing in place.
        if (DB::table('careers')->count() === 0) {
            return;
        }

        (new CareerBankSeeder)->run();
        (new QuizSeeder)->run();
        (new ContentLibrarySeeder)->run();
    }

    public function down(): void
    {
        // Catalogue refresh is not reversible; only the added column is.
        if (Schema::hasColumn('resources', 'contents')) {
            Schema::table('resources', function (Blueprint $table) {
                $table->dropColumn('contents');
            });
        }
    }
};
