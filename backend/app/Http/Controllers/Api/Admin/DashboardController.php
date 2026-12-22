<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Models\Career;
use App\Models\Feedback;
use App\Models\Multimedia;
use App\Models\QuizAttempt;
use App\Models\Resource;
use App\Models\SuccessStory;
use App\Models\Tag;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\DB;

class DashboardController extends Controller
{
    public function show(): JsonResponse
    {
        // Aggregates are written to be portable across PostgreSQL (Railway),
        // MySQL and SQLite: group by the same expression that is selected
        // instead of relying on output-column aliases, and cast counts/sums
        // to int because PostgreSQL returns them as strings.
        $roles = User::query()
            ->select('role')
            ->selectRaw('COUNT(*) as total')
            ->groupBy('role')
            ->get()
            ->mapWithKeys(fn ($row) => [$row->role => (int) $row->total]);

        $registrations = User::query()
            ->where('created_at', '>=', now()->subDays(29)->startOfDay())
            ->selectRaw('DATE(created_at) as day, COUNT(*) as total')
            ->groupByRaw('DATE(created_at)')
            ->orderByRaw('DATE(created_at)')
            ->get()
            ->map(fn ($row) => [
                'day' => is_string($row->day) ? substr($row->day, 0, 10) : $row->day,
                'total' => (int) $row->total,
            ]);

        $engagement = DB::table('recent_views')
            ->where('viewable_type', Career::class)
            ->selectRaw('viewable_id, SUM(view_count) as total')
            ->groupBy('viewable_id')
            ->pluck('total', 'viewable_id');

        $topCareers = Career::query()
            ->with('domain:id,name')
            ->get(['id', 'career_domain_id', 'title', 'slug'])
            ->map(function (Career $career) use ($engagement) {
                $career->engagement = (int) ($engagement[$career->id] ?? 0);

                return $career;
            })
            ->sortByDesc('engagement')
            ->take(6)
            ->values();

        $feedbackByType = Feedback::query()
            ->select('type')
            ->selectRaw('COUNT(*) as total')
            ->groupBy('type')
            ->get()
            ->mapWithKeys(fn ($row) => [$row->type => (int) $row->total]);

        return response()->json(['success' => true, 'message' => 'Administrator dashboard retrieved.', 'data' => [
            'kpis' => [
                'users' => User::count(),
                'active_users' => User::where('is_active', true)->count(),
                'careers' => Career::count(),
                'quiz_attempts' => QuizAttempt::where('status', 'completed')->count(),
                'pending_stories' => SuccessStory::where('status', 'pending')->count(),
                'unresolved_feedback' => Feedback::whereNotIn('status', ['resolved', 'closed'])->count(),
                'resource_downloads' => (int) Resource::sum('download_count'),
                'multimedia_views' => (int) Multimedia::sum('view_count'),
            ],
            'users_by_role' => $roles,
            'registrations' => $registrations,
            'top_careers' => $topCareers,
            'feedback_by_type' => $feedbackByType,
        ]]);
    }

    public function options(): JsonResponse
    {
        return response()->json(['success' => true, 'message' => 'Administrator catalogue options retrieved.', 'data' => [
            'tags' => Tag::orderBy('name')->get(['id', 'name']),
            'careers' => Career::orderBy('title')->get(['id', 'title']),
        ]]);
    }
}
