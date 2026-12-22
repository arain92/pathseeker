<?php

namespace Database\Seeders;

use App\Models\Career;
use App\Models\CareerDomain;
use App\Models\Skill;
use Illuminate\Database\Seeder;

/**
 * Career catalogue: 40 careers across 10 domains, each with its own
 * summary, description, responsibilities, skills, salary range and
 * demand level (see data/careers.php). Safe to re-run: rows are matched
 * by slug and catalogue fields are refreshed. The catalogue is not user
 * data, so refreshing it does not touch accounts, bookmarks or roadmaps.
 */
class CareerBankSeeder extends Seeder
{
    public function run(): void
    {
        $catalogue = [
            'Technology' => ['Software Engineer', 'Data Engineer', 'Cybersecurity Analyst', 'Cloud Engineer'],
            'Healthcare' => ['Registered Nurse', 'Physiotherapist', 'Health Informatics Specialist', 'Clinical Research Coordinator'],
            'Business' => ['Product Manager', 'Business Analyst', 'Operations Manager', 'Management Consultant'],
            'Engineering' => ['Civil Engineer', 'Mechanical Engineer', 'Electrical Engineer', 'Renewable Energy Engineer'],
            'Arts & Design' => ['UX Designer', 'Graphic Designer', 'Product Designer', 'Motion Designer'],
            'Education' => ['Secondary School Teacher', 'Instructional Designer', 'Academic Advisor', 'Education Program Manager'],
            'Finance' => ['Financial Analyst', 'Risk Analyst', 'Accountant', 'Investment Research Associate'],
            'Science' => ['Environmental Scientist', 'Laboratory Scientist', 'Research Scientist', 'Bioinformatics Analyst'],
            'Media' => ['Content Strategist', 'Multimedia Producer', 'Journalist', 'Digital Marketing Specialist'],
            'Public Service' => ['Policy Analyst', 'Urban Planner', 'Community Development Officer', 'Public Health Officer'],
        ];
        $domainDescriptions = [
            'Technology' => 'Builds dependable digital systems that solve practical problems for people and organizations.',
            'Healthcare' => 'Improves health outcomes through evidence-based care, coordination, research, or responsible technology.',
            'Business' => 'Turns customer, operational, and market evidence into decisions that improve organizations.',
            'Engineering' => 'Applies mathematics, science, and design discipline to create safe and useful physical systems.',
            'Arts & Design' => 'Combines visual craft, user understanding, and iteration to communicate or improve experiences.',
            'Education' => 'Creates guidance and learning experiences that help people develop lasting capability.',
            'Finance' => 'Uses structured financial information to support accountable decisions, planning, and risk management.',
            'Science' => 'Investigates questions systematically and communicates findings with evidence and appropriate uncertainty.',
            'Media' => 'Researches, shapes, and distributes accurate stories or campaigns for specific audiences.',
            'Public Service' => 'Designs or delivers programs and policies intended to improve communities and public systems.',
        ];
        $content = require __DIR__.'/data/careers.php';

        foreach ($catalogue as $domainName => $titles) {
            $order = array_search($domainName, array_keys($catalogue), true);
            $domain = CareerDomain::updateOrCreate(
                ['slug' => str($domainName)->slug()],
                ['name' => $domainName, 'description' => $domainDescriptions[$domainName], 'icon' => str($domainName)->slug(), 'sort_order' => $order],
            );
            foreach ($titles as $title) {
                $slug = str($title)->slug()->toString();
                $data = $content[$slug];
                $career = Career::updateOrCreate(['slug' => $slug], [
                    'career_domain_id' => $domain->id,
                    'title' => $title,
                    'summary' => $data['summary'],
                    'description' => $data['description'],
                    'responsibilities' => $data['responsibilities'],
                    'education_pathway' => $data['education_pathway'],
                    'education_level' => $data['education_level'],
                    'experience_level' => $data['experience_level'],
                    'salary_min' => $data['salary_min'],
                    'salary_max' => $data['salary_max'],
                    'currency' => 'USD',
                    'salary_context' => 'Illustrative annual range for planning; not live or location-adjusted labour data.',
                    'demand_level' => $data['demand_level'],
                    'future_outlook' => $data['future_outlook'],
                    'icon' => $slug,
                    'is_published' => true,
                ]);

                $sync = [];
                foreach ($data['skills_required'] as $position => $name) {
                    $skill = Skill::firstOrCreate(['slug' => str($name)->slug()], ['name' => $name]);
                    $sync[$skill->id] = ['importance' => 'required', 'weight' => 5 - min($position, 2)];
                }
                foreach ($data['skills_recommended'] as $name) {
                    $skill = Skill::firstOrCreate(['slug' => str($name)->slug()], ['name' => $name]);
                    $sync[$skill->id] ??= ['importance' => 'recommended', 'weight' => 2];
                }
                $career->skills()->sync($sync);
            }
        }
    }
}
