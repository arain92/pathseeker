<?php

namespace Database\Seeders;

use App\Models\Career;
use App\Models\Interest;
use App\Models\QuizQuestion;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;

/**
 * Interest Quiz: 30 real-life scenario questions. Each option is a
 * concrete activity carrying weights across the 10 preference
 * dimensions (primary 2, secondary 1); primary weights are balanced
 * 11-13 per dimension so no field is structurally favoured. There is
 * no agree/disagree scale and no obviously "best" answer.
 *
 * Re-running replaces the active question set: questions not in the
 * list below are deactivated (is_active = false), never deleted, so
 * existing attempts, answers and results keep their history. Students
 * retaking the quiz get the new questions.
 *
 * Also seeds each career's own dimension vector (data/careers.php), so
 * careers inside one domain rank differently.
 */
class QuizSeeder extends Seeder
{
    public function run(): void
    {
        $questions = [
            ['Your school is holding a fest and needs student helpers. What would you choose?', [
                ['Build the online registration form for visitors', ['technical' => 2, 'practical' => 1]],
                ['Design the poster and the look of the stage', ['creative' => 2, 'organization' => 1]],
                ['Handle the budget and talk to sponsors', ['organization' => 2, 'entrepreneurship' => 1]],
                ['Host the programme and manage the stage flow', ['leadership' => 2, 'communication' => 1]],
            ]],
            ['A friend\'s phone keeps restarting. What do you do first?', [
                ['Search for the cause and test fixes one by one', ['technical' => 2, 'research' => 1]],
                ['Open it up or take it to a repair shop and watch how it is fixed', ['practical' => 2, 'technical' => 1]],
                ['Compare replacement phones that fit their budget', ['analytical' => 2, 'organization' => 1]],
                ['Ask around to find who faced the same problem', ['social' => 2, 'communication' => 1]],
            ]],
            ['In a group project, which job usually ends up with you?', [
                ['Dividing the tasks and tracking deadlines', ['organization' => 2, 'leadership' => 1]],
                ['Doing the research nobody else wants to do', ['research' => 2, 'analytical' => 1]],
                ['Leading the presentation and answering questions', ['leadership' => 2, 'communication' => 1]],
                ['Building the actual model or prototype', ['practical' => 2, 'technical' => 1]],
            ]],
            ['You can join one free elective this term. Which one?', [
                ['Robotics club, building robots with your hands', ['practical' => 2, 'technical' => 1]],
                ['Psychology: understanding and helping people', ['social' => 2, 'research' => 1]],
                ['Starting a small student business', ['entrepreneurship' => 2, 'leadership' => 1]],
                ['Film and media production', ['creative' => 2, 'communication' => 1]],
            ]],
            ['You have a free Saturday with nothing planned. What sounds best?', [
                ['Repairing a bicycle or fixing things at home', ['practical' => 2, 'technical' => 1]],
                ['Reading about space, history or how things work', ['research' => 2, 'analytical' => 1]],
                ['Organising a cricket match for your street', ['leadership' => 2, 'social' => 1]],
                ['Drawing, designing or writing a story', ['creative' => 2, 'entrepreneurship' => 1]],
            ]],
            ['A local shop is losing customers. What is your first idea?', [
                ['Check their sales numbers to find where money is leaking', ['analytical' => 2, 'research' => 1]],
                ['Run their social media and reply to customers', ['communication' => 2, 'creative' => 1]],
                ['Talk to customers and ask what they really want', ['social' => 2, 'communication' => 1]],
                ['Plan a loyalty scheme and special offers', ['entrepreneurship' => 2, 'organization' => 1]],
            ]],
            ['Which compliment would make you happiest?', [
                ['"You explained that so clearly."', ['communication' => 2, 'social' => 1]],
                ['"You fixed what nobody else could fix."', ['technical' => 2, 'practical' => 1]],
                ['"You kept the whole team together."', ['leadership' => 2, 'social' => 1]],
                ['"Your idea was completely original."', ['creative' => 2, 'entrepreneurship' => 1]],
            ]],
            ['Your class is planning a study trip. What part do you take?', [
                ['Making the route plan and budget list', ['organization' => 2, 'analytical' => 1]],
                ['Interviewing people and presenting the trip story', ['communication' => 2, 'creative' => 1]],
                ['Keeping the group together and checking headcounts', ['leadership' => 2, 'social' => 1]],
                ['Researching the history of the places you will visit', ['research' => 2, 'communication' => 1]],
            ]],
            ['For the science fair, which project would you pick?', [
                ['Testing water quality in your area', ['research' => 2, 'practical' => 1]],
                ['Building an app that shows live results', ['technical' => 2, 'analytical' => 1]],
                ['Presenting your findings clearly to the judges', ['communication' => 2, 'creative' => 1]],
                ['Talking to students about their habits and concerns', ['social' => 2, 'analytical' => 1]],
            ]],
            ['Your younger cousin is struggling with maths. How do you help?', [
                ['Sit with them patiently and teach step by step', ['social' => 2, 'communication' => 1]],
                ['Find the pattern in where their mistakes happen', ['analytical' => 2, 'research' => 1]],
                ['Make practice cards and a board game by hand', ['practical' => 2, 'creative' => 1]],
                ['Make a daily practice timetable and check it', ['organization' => 2, 'leadership' => 1]],
            ]],
            ['You have an idea for a phone app. What do you do first?', [
                ['Build a rough working version yourself', ['technical' => 2, 'entrepreneurship' => 1]],
                ['Write the pitch that explains why people need it', ['communication' => 2, 'creative' => 1]],
                ['Ask people what problem they actually need solved', ['research' => 2, 'social' => 1]],
                ['Plan the launch, pricing and promotion', ['entrepreneurship' => 2, 'organization' => 1]],
            ]],
            ['Your neighbourhood is running a clean-up drive. Your role?', [
                ['Lead the volunteers and assign areas', ['leadership' => 2, 'organization' => 1]],
                ['Go door to door convincing shopkeepers to join', ['communication' => 2, 'social' => 1]],
                ['Map the dirtiest spots and track progress', ['analytical' => 2, 'research' => 1]],
                ['Arrange tools and gloves and work hands-on', ['practical' => 2, 'social' => 1]],
            ]],
            ['Which class do you enjoy the most?', [
                ['Maths, especially puzzles and problem solving', ['analytical' => 2, 'technical' => 1]],
                ['Art and design', ['creative' => 2, 'practical' => 1]],
                ['Biology, especially experiments in the lab', ['research' => 2, 'practical' => 1]],
                ['Leading class discussions and debates', ['leadership' => 2, 'communication' => 1]],
            ]],
            ['The classroom fan stops working in summer. You would…', [
                ['Check the wiring and try to fix it', ['technical' => 2, 'practical' => 1]],
                ['Report it and keep following up until it is repaired', ['organization' => 2, 'communication' => 1]],
                ['Compare repair and replacement costs', ['analytical' => 2, 'organization' => 1]],
                ['Suggest collecting a small fund from the class', ['entrepreneurship' => 2, 'social' => 1]],
            ]],
            ['If you started a YouTube channel, it would be about…', [
                ['Repairing gadgets and explaining how they work', ['technical' => 2, 'practical' => 1]],
                ['Short films, skits or animations', ['creative' => 2, 'leadership' => 1]],
                ['Explaining science in simple words', ['communication' => 2, 'research' => 1]],
                ['Stories of people who built successful businesses', ['entrepreneurship' => 2, 'leadership' => 1]],
            ]],
            ['You volunteer at a hospital for a week. Where do you fit best?', [
                ['Comforting patients and their families', ['social' => 2, 'communication' => 1]],
                ['Organising records and appointments', ['organization' => 2, 'technical' => 1]],
                ['Observing doctors and supporting patients', ['social' => 2, 'research' => 1]],
                ['Helping maintain and check equipment', ['technical' => 2, 'practical' => 1]],
            ]],
            ['There is a big family wedding coming up. You take charge of…', [
                ['The guest list and the budget', ['organization' => 2, 'analytical' => 1]],
                ['Setting up decoration and arrangements yourself', ['practical' => 2, 'creative' => 1]],
                ['Coordinating relatives and their tasks', ['leadership' => 2, 'social' => 1]],
                ['Photos and editing the wedding video', ['creative' => 2, 'technical' => 1]],
            ]],
            ['Exam week is near. What is your revision style?', [
                ['A timetable and checklist for every subject', ['organization' => 2, 'analytical' => 1]],
                ['Teaching friends, which also clears your own concepts', ['communication' => 2, 'social' => 1]],
                ['Solving past papers and analysing your mistakes', ['analytical' => 2, 'research' => 1]],
                ['Making flashcards and summary charts by hand', ['practical' => 2, 'creative' => 1]],
            ]],
            ['On a visit to a village, what would you most like to do?', [
                ['Test the soil and water and share the results', ['research' => 2, 'practical' => 1]],
                ['Design a better way to water the fields', ['technical' => 2, 'practical' => 1]],
                ['Help farmers sell their produce online', ['entrepreneurship' => 2, 'communication' => 1]],
                ['Organise a meeting where farmers share their problems', ['leadership' => 2, 'social' => 1]],
            ]],
            ['In a debate, your strongest weapon is…', [
                ['Facts and numbers that support your side', ['analytical' => 2, 'communication' => 1]],
                ['A story that moves the audience', ['communication' => 2, 'creative' => 1]],
                ['A practical business-like solution', ['entrepreneurship' => 2, 'leadership' => 1]],
                ['Deep research on both sides of the topic', ['research' => 2, 'analytical' => 1]],
            ]],
            ['You can pick one internship. Which office do you choose?', [
                ['A software company', ['technical' => 2, 'analytical' => 1]],
                ['An NGO working with local communities', ['social' => 2, 'leadership' => 1]],
                ['An advertising agency', ['creative' => 2, 'communication' => 1]],
                ['A bank office, keeping records in order', ['organization' => 2, 'analytical' => 1]],
            ]],
            ['You and your friends are building a clubhouse. You would…', [
                ['Start building the frame and structure', ['practical' => 2, 'creative' => 1]],
                ['Measure everything and calculate the materials', ['analytical' => 2, 'practical' => 1]],
                ['Lead the team and keep everyone working', ['leadership' => 2, 'practical' => 1]],
                ['Arrange materials and keep the budget in order', ['organization' => 2, 'entrepreneurship' => 1]],
            ]],
            ['Which news story do you open first?', [
                ['A new technology or invention', ['technical' => 2, 'research' => 1]],
                ['A human story about helping others', ['communication' => 2, 'social' => 1]],
                ['Business, markets and new startups', ['entrepreneurship' => 2, 'analytical' => 1]],
                ['Films, art and design', ['creative' => 2, 'research' => 1]],
            ]],
            ['Your team keeps losing matches. What do you do?', [
                ['Analyse the opponents and change the strategy', ['analytical' => 2, 'leadership' => 1]],
                ['Motivate teammates so nobody gives up', ['leadership' => 2, 'social' => 1]],
                ['Run extra practice drills every day', ['practical' => 2, 'organization' => 1]],
                ['Record matches and edit highlight videos', ['creative' => 2, 'technical' => 1]],
            ]],
            ['Your school library needs improvement. Your project?', [
                ['A catalogue system to track borrowed books', ['organization' => 2, 'technical' => 1]],
                ['A reading club for younger students', ['social' => 2, 'communication' => 1]],
                ['Researching and displaying rare, interesting books', ['research' => 2, 'creative' => 1]],
                ['A fundraiser to buy new books', ['entrepreneurship' => 2, 'leadership' => 1]],
            ]],
            ['Flood relief work is happening in your city. You help by…', [
                ['Organising and distributing supplies', ['organization' => 2, 'social' => 1]],
                ['Mapping affected areas using data', ['analytical' => 2, 'technical' => 1]],
                ['Helping families set up tents and a kitchen', ['practical' => 2, 'social' => 1]],
                ['Repairing pumps and generators', ['practical' => 2, 'technical' => 1]],
            ]],
            ['You can learn from one mentor for a month. Who do you pick?', [
                ['An engineer or inventor', ['technical' => 2, 'research' => 1]],
                ['A teacher or counsellor', ['social' => 2, 'communication' => 1]],
                ['A startup founder', ['entrepreneurship' => 2, 'leadership' => 1]],
                ['An artist or designer', ['creative' => 2, 'entrepreneurship' => 1]],
            ]],
            ['Your class is making a magazine. Your job?', [
                ['Writing the articles', ['communication' => 2, 'creative' => 1]],
                ['Designing the layout of every page', ['creative' => 2, 'technical' => 1]],
                ['Checking facts and editing carefully', ['research' => 2, 'organization' => 1]],
                ['Selling advertisements and subscriptions', ['entrepreneurship' => 2, 'communication' => 1]],
            ]],
            ['Your lab experiment gives the wrong result. You…', [
                ['Repeat it carefully, checking every step', ['research' => 2, 'organization' => 1]],
                ['Redesign the apparatus and try a new setup', ['practical' => 2, 'technical' => 1]],
                ['Analyse the data to find where the error crept in', ['analytical' => 2, 'research' => 1]],
                ['Lead a class discussion on what the failure taught you', ['leadership' => 2, 'communication' => 1]],
            ]],
            ['Picture your future workplace. Which feels right?', [
                ['A laboratory or research centre', ['research' => 2, 'technical' => 1]],
                ['A hospital or school, helping people every day', ['social' => 2, 'practical' => 1]],
                ['Your own company, building a business', ['entrepreneurship' => 2, 'leadership' => 1]],
                ['A studio creating media and designs', ['creative' => 2, 'entrepreneurship' => 1]],
            ]],        ];

        $activePrompts = [];
        foreach ($questions as $index => [$prompt, $options]) {
            $activePrompts[] = $prompt;
            $question = QuizQuestion::updateOrCreate(
                ['prompt' => $prompt],
                ['section' => 'Interest Quiz', 'type' => 'scenario', 'sort_order' => $index + 1, 'is_active' => true],
            );
            foreach ($options as $position => [$label, $weights]) {
                $question->options()->updateOrCreate(
                    ['value' => chr(ord('a') + $position)],
                    ['label' => $label, 'dimension_weights' => $weights, 'sort_order' => $position + 1],
                );
            }
        }
        // Retire any older question set without deleting attempt history.
        QuizQuestion::query()->whereNotIn('prompt', $activePrompts)->update(['is_active' => false]);

        $content = require __DIR__.'/data/careers.php';
        $interestNames = ['Technology' => 'Building Technology', 'Healthcare' => 'Health and Wellbeing', 'Business' => 'Business Strategy', 'Engineering' => 'Engineering Systems', 'Arts & Design' => 'Creative Expression', 'Education' => 'Teaching and Mentoring', 'Finance' => 'Financial Systems', 'Science' => 'Scientific Discovery', 'Media' => 'Media and Storytelling', 'Public Service' => 'Public Service'];
        foreach (Career::query()->with('domain')->get() as $career) {
            $vector = $content[$career->slug]['vector'] ?? [];
            DB::table('career_dimension_weights')->where('career_id', $career->id)->delete();
            foreach ($vector as $dimension => $weight) {
                DB::table('career_dimension_weights')->insert(['career_id' => $career->id, 'dimension' => $dimension, 'weight' => $weight]);
            }
            $interest = Interest::where('name', $interestNames[$career->domain->name] ?? '')->first();
            if ($interest) {
                DB::table('career_interest_weights')->updateOrInsert(['career_id' => $career->id, 'interest_id' => $interest->id], ['weight' => 1]);
            }
        }
    }
}
