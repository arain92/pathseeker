<?php

namespace Database\Seeders;

use App\Models\Multimedia;
use App\Models\Resource;
use App\Models\SuccessStory;
use App\Models\Tag;
use Illuminate\Database\Seeder;

/**
 * Content library: resources, real videos and sample journeys
 * (see data/content-library.php). Honesty rules:
 *  - resource type/tags/category match the title; download counts are
 *    small, varied starting values, not a generated sequence; every
 *    resource carries its full body content in-app (data/resource-bodies.php)
 *    with download/print, no placeholder external links;
 *  - multimedia items are real, embeddable YouTube videos verified via
 *    oEmbed (title/channel in the data file match the actual video),
 *    no fake ratings, the stored text is a summary and labelled as one;
 *  - stories are clearly labelled example journeys, not real people.
 * Safe to re-run: rows matched by slug, catalogue fields refreshed.
 */
class ContentLibrarySeeder extends Seeder
{
    public function run(): void
    {
        $data = require __DIR__.'/data/content-library.php';
        $bodies = require __DIR__.'/data/resource-bodies.php';
        $tagNames = ['Beginner', 'Skill Building', 'Interview', 'Resume', 'Career Planning', 'Professional Growth', 'Scholarship', 'Portfolio'];
        $tags = collect($tagNames)->mapWithKeys(fn ($name) => [$name => Tag::firstOrCreate(['slug' => str($name)->slug()], ['name' => $name])]);

        $resourceDescriptions = [
            'Career Decision Canvas' => 'A one-page canvas for comparing career options against your interests, skills and constraints.',
            'Skills Evidence Workbook' => 'Turn coursework and projects into documented evidence of the skills employers ask for.',
            'Interview Story Builder' => 'Structure your experience into clear STAR stories you can tell with confidence.',
            'Resume Impact Checklist' => 'A practical checklist for rewriting resume bullets around measurable impact.',
            'Portfolio Project Planner' => 'Plan a portfolio project that proves a target skill, from brief to publishable result.',
            'Scholarship Search Map' => 'Map scholarship deadlines, eligibility and documents so nothing is missed.',
            'Professional Transition Guide' => 'A step-by-step guide for moving between roles without losing momentum.',
            'Networking Conversation Cards' => 'Prompts and openers for useful, low-pressure professional conversations.',
            'Career Research Scorecard' => 'Score careers you are researching on demand, fit, growth and entry cost.',
            'Graduate First-90-Days Guide' => 'What to focus on in your first three months in a new graduate role.',
            'Technical Interview Prep Map' => 'A preparation map for technical interviews: topics, practice and review loops.',
            'Personal Brand Audit' => 'Audit how your profiles and portfolio present you, and fix the gaps.',
            'Learning Roadmap Template' => 'A reusable template for turning a learning goal into weekly milestones.',
            'Workplace Strengths Reflection' => 'Reflect on situations where you did your best work to name your strengths.',
            'Opportunity Comparison Matrix' => 'Compare job or study opportunities side by side with weighted criteria.',
        ];
        $resourceThumbs = [
            'https://images.unsplash.com/photo-1456324504439-367cee3b3c32',
            'https://images.unsplash.com/photo-1495446815901-a7297e633e8d',
            'https://images.unsplash.com/photo-1516321318423-f06f85e504b3',
        ];
        $i = 0;
        foreach ($resourceDescriptions as $title => $description) {
            $slug = str($title)->slug()->toString();
            $item = $data['resources'][$slug];
            $resource = Resource::updateOrCreate(['slug' => $slug], [
                'title' => $title,
                'description' => $description,
                'contents' => $item['contents'],
                'body' => $bodies[$slug] ?? null,
                'type' => $item['type'],
                'audience' => $item['audience'],
                'category' => $item['category'],
                'file_url' => '/resources/'.$slug,
                'download_count' => $item['downloads'],
                'is_published' => true,
                'thumbnail_url' => $resourceThumbs[$i % 3].'?auto=format&fit=crop&w=900&q=80',
            ]);
            $resource->tags()->sync(collect($item['tags'])->map(fn ($name) => $tags[$name]->id)->all());
            $i++;
        }

        $mediaItems = [
            'how-to-read-a-career-roadmap' => ['How to Read a Career Roadmap When the Path Isn\'t Straight', 'Why career paths zigzag, and how to read roadmap stages, milestones and evidence without treating them as a fixed ladder.'],
            'turning-skills-into-evidence' => ['Turning Skills into Evidence', 'Why claimed skills persuade nobody, and how small projects and case studies change that.'],
            'inside-a-data-career' => ['Inside a Data Career: What a Data Analyst Does', 'What data analysts actually do day to day: gathering, cleaning, analysing and presenting data.'],
            'designing-a-useful-portfolio' => ['Designing a Useful Portfolio: Case Studies That Show Your Thinking', 'Portfolio structure that shows process and outcomes, not just final screens.'],
            'interview-answers-with-structure' => ['Interview Answers with Structure', 'Answer common interview questions with the STAR structure: situation, task, action, result.'],
            'exploring-healthcare-pathways' => ['Exploring Healthcare Pathways', 'Clinical, diagnostic, informatics, support and biotech routes compared honestly.'],
            'career-change-without-guesswork' => ['Career Change without Guesswork', 'Test a new direction with transferable skills and small experiments before committing fully.'],
            'research-careers-explained' => ['Research Careers Explained', 'How research roles differ across academia, industry, government and nonprofits.'],
            'building-professional-confidence' => ['Building Professional Confidence', 'Practical habits for speaking up, presenting and being visible at work.'],
            'engineering-pathways-overview' => ['Engineering Pathways Overview', 'Civil, mechanical, electrical, chemical and other branches, and what each demands.'],
            'finding-your-working-style' => ['Finding Your Working Style: Autonomy, Flexibility and Culture', 'Use your working-style signals to shortlist environments, not just job titles.'],
            'from-interests-to-experiments' => ['From Interests to Experiments', 'Turn an interest into a small prototype with a clear success signal, from Designing Your Life.'],
        ];
        foreach ($mediaItems as $slug => [$title, $description]) {
            $item = $data['multimedia'][$slug];
            $media = Multimedia::updateOrCreate(['slug' => $slug], [
                'title' => $title,
                'description' => $description,
                'type' => 'video',
                'source_url' => 'https://www.youtube-nocookie.com/embed/'.$item['video_id'],
                'transcript' => $item['summary'],
                'category' => $item['category'],
                'duration_seconds' => $item['duration_seconds'] ?? null,
                'view_count' => $item['views'],
                'is_published' => true,
                'thumbnail_url' => 'https://i.ytimg.com/vi/'.$item['video_id'].'/hqdefault.jpg',
            ]);
            $media->tags()->sync(collect($item['tags'])->map(fn ($name) => $tags[$name]->id)->all());
        }

        $people = [
            ['Amina Raza', 'UX Researcher', 'Arts & Design'],
            ['Bilal Noor', 'Cloud Engineer', 'Technology'],
            ['Hira Malik', 'Public Health Analyst', 'Healthcare'],
            ['Usman Tariq', 'Financial Analyst', 'Finance'],
            ['Noor Fatima', 'Science Educator', 'Education'],
            ['Zain Ali', 'Civil Engineer', 'Engineering'],
            ['Maha Khan', 'Content Strategist', 'Media'],
            ['Rayyan Ahmed', 'Data Analyst', 'Technology'],
        ];
        foreach ($people as $index => [$name, $career, $domain]) {
            $slug = str($name.'-'.$career)->slug()->toString();
            $story = $data['stories'][$slug];
            SuccessStory::updateOrCreate(['slug' => $slug], [
                'person_name' => $name,
                'career_title' => $career,
                'domain' => $domain,
                'summary' => $story['summary'],
                'timeline' => $story['timeline'],
                'advice' => $story['advice'],
                'status' => 'approved',
                'published_at' => now()->subDays(30 - $index),
            ]);
        }
    }
}
