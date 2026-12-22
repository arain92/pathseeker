<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

/**
 * Soften seeded "demo" wording in existing production data.
 *
 * Seeders only run on an empty database (see app:bootstrap-db), so wording
 * changes in seeders never reach the live catalogue. This migration updates
 * only rows that still carry the exact original seeded strings, so any
 * content edited through the admin panel is left untouched. Counters
 * (downloads/views) are deliberately not touched.
 */
return new class extends Migration
{
    public function up(): void
    {
        DB::table('careers')
            ->where('salary_context', 'Seeded annual demo range; not live or location-adjusted labour data.')
            ->update(['salary_context' => 'Illustrative annual range for planning; not live or location-adjusted labour data.']);

        DB::table('careers')
            ->where('future_outlook', 'Catalogue outlook for demonstration, not an external live market feed.')
            ->update(['future_outlook' => 'Illustrative catalogue outlook for planning, not an external live market feed.']);

        // Fix "A Academic Advisor ..." style article errors in seeded
        // descriptions that still match the original template.
        foreach (DB::table('careers')->select(['id', 'title', 'description'])->get() as $career) {
            $oldPrefix = "A {$career->title} works across";
            if (! str_starts_with($career->description, $oldPrefix)) {
                continue;
            }
            $article = str_starts_with($career->title, 'UX ')
                ? 'A'
                : (in_array(strtolower($career->title[0]), ['a', 'e', 'i', 'o', 'u'], true) ? 'An' : 'A');
            if ($article !== 'A') {
                DB::table('careers')->where('id', $career->id)->update([
                    'description' => $article.substr($career->description, 1),
                ]);
            }
        }

        $resourceDescriptions = [
            'career-decision-canvas' => 'A one-page canvas for comparing career options against your interests, skills and constraints.',
            'skills-evidence-workbook' => 'Turn coursework and projects into documented evidence of the skills employers ask for.',
            'interview-story-builder' => 'Structure your experience into clear STAR stories you can tell with confidence.',
            'resume-impact-checklist' => 'A practical checklist for rewriting resume bullets around measurable impact.',
            'portfolio-project-planner' => 'Plan a portfolio project that proves a target skill, from brief to publishable result.',
            'scholarship-search-map' => 'Map scholarship deadlines, eligibility and documents so nothing is missed.',
            'professional-transition-guide' => 'A step-by-step guide for moving between roles without losing momentum.',
            'networking-conversation-cards' => 'Prompts and openers for useful, low-pressure professional conversations.',
            'career-research-scorecard' => 'Score careers you are researching on demand, fit, growth and entry cost.',
            'graduate-first-90-days-guide' => 'What to focus on in your first three months in a new graduate role.',
            'technical-interview-prep-map' => 'A preparation map for technical interviews: topics, practice and review loops.',
            'personal-brand-audit' => 'Audit how your profiles and portfolio present you, and fix the gaps.',
            'learning-roadmap-template' => 'A reusable template for turning a learning goal into weekly milestones.',
            'workplace-strengths-reflection' => 'Reflect on situations where you did your best work to name your strengths.',
            'opportunity-comparison-matrix' => 'Compare job or study opportunities side by side with weighted criteria.',
        ];
        foreach ($resourceDescriptions as $slug => $description) {
            DB::table('resources')
                ->where('slug', $slug)
                ->where('description', 'A practical structured tool with prompts that turn career exploration into documented next actions.')
                ->update(['description' => $description]);
        }

        $mediaDescriptions = [
            'how-to-read-a-career-roadmap' => 'How roadmap stages, milestones and evidence fit together, with a worked example.',
            'turning-skills-into-evidence' => 'Why claimed skills persuade nobody, and how small projects change that.',
            'inside-a-data-career' => 'What data engineers and analysts actually do day to day.',
            'designing-a-useful-portfolio' => 'Portfolio structure that shows process and outcomes, not just final screens.',
            'interview-answers-with-structure' => 'Answer common interview questions with a clear beginning, middle and result.',
            'exploring-healthcare-pathways' => 'Clinical, research and health-technology routes compared honestly.',
            'career-change-without-guesswork' => 'Test a new direction with small experiments before committing fully.',
            'research-careers-explained' => 'How research roles differ across academia, industry and public sector.',
            'building-professional-confidence' => 'Practical habits for speaking up, presenting and being visible at work.',
            'engineering-pathways-overview' => 'Civil, mechanical, electrical and renewable routes and what each demands.',
            'finding-your-working-style' => 'Use your working-style signals to shortlist environments, not just job titles.',
            'from-interests-to-experiments' => 'Turn an interest into a two-week experiment with a clear success signal.',
        ];
        foreach ($mediaDescriptions as $slug => $description) {
            DB::table('multimedia')
                ->where('slug', $slug)
                ->where('description', 'A concise PathSeeker explainer that breaks the topic into practical decisions and next steps.')
                ->update(['description' => $description]);
        }

        DB::table('multimedia')
            ->where('transcript', 'like', 'This demonstration transcript summarizes%')
            ->update(['transcript' => DB::raw("REPLACE(transcript, 'This demonstration transcript summarizes', 'This transcript summarizes')")]);
    }

    public function down(): void
    {
        // Wording-only change; intentionally not reversed.
    }
};
