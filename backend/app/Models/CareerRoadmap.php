<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class CareerRoadmap extends Model
{
    protected $guarded = ['id'];

    protected function casts(): array
    {
        return [
            'target_date' => 'date:Y-m-d',
        ];
    }

    public function user()
    {
        return $this->belongsTo(User::class);
    }

    public function career()
    {
        return $this->belongsTo(Career::class);
    }

    public function steps()
    {
        return $this->hasMany(RoadmapStep::class)->orderBy('sort_order')->orderBy('id');
    }

    public function progressPercentage(): int
    {
        $steps = $this->relationLoaded('steps') ? $this->steps : $this->steps()->get();
        $total = $steps->count();
        if ($total === 0) {
            return 0;
        }

        $completed = $steps->where('is_completed', true)->count();

        return (int) round(($completed / $total) * 100);
    }

    public function refreshCompletionStatus(): void
    {
        $steps = $this->steps()->get(['id', 'is_completed']);
        $nextStatus = $steps->isNotEmpty() && $steps->every(fn (RoadmapStep $step) => $step->is_completed)
            ? 'completed'
            : 'active';

        if ($this->status !== $nextStatus) {
            $this->update(['status' => $nextStatus]);
        }
    }
}
