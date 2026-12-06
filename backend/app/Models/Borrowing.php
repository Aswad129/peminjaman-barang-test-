<?php

namespace App\Models;

use Carbon\Carbon;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Borrowing extends Model
{
    public const DAILY_FINE_RATE = 5000;

    protected $fillable = [
        'borrow_code',
        'user_id',
        'item_id',
        'quantity',
        'borrow_date',
        'due_date',
        'return_date',
        'status',
        'purpose',
        'admin_notes',
        'return_condition',
        'return_notes',
        'fine_amount',
        'approved_by',
        'approved_at',
        'returned_by',
        'returned_at',
    ];

    protected $appends = [
        'is_overdue',
        'days_overdue',
        'estimated_fine',
    ];

    protected function casts(): array
    {
        return [
            'quantity' => 'integer',
            'fine_amount' => 'integer',
            'borrow_date' => 'date:Y-m-d',
            'due_date' => 'date:Y-m-d',
            'return_date' => 'date:Y-m-d',
            'approved_at' => 'datetime',
            'returned_at' => 'datetime',
        ];
    }

    public function getDaysOverdueAttribute(): int
    {
        if (! $this->due_date) {
            return 0;
        }

        $due = Carbon::parse($this->due_date)->startOfDay();

        if ($this->status === 'returned' && $this->return_date) {
            $returned = Carbon::parse($this->return_date)->startOfDay();

            return $returned->greaterThan($due) ? $due->diffInDays($returned) : 0;
        }

        if ($this->status === 'borrowed') {
            $today = Carbon::today();

            return $today->greaterThan($due) ? $due->diffInDays($today) : 0;
        }

        return 0;
    }

    public function getIsOverdueAttribute(): bool
    {
        return $this->status === 'borrowed' && $this->days_overdue > 0;
    }

    public function getEstimatedFineAttribute(): int
    {
        if ($this->status === 'returned') {
            return (int) $this->fine_amount;
        }

        return $this->days_overdue * self::DAILY_FINE_RATE * max(1, (int) $this->quantity);
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function item(): BelongsTo
    {
        return $this->belongsTo(Item::class);
    }

    public function approver(): BelongsTo
    {
        return $this->belongsTo(User::class, 'approved_by');
    }

    public function returner(): BelongsTo
    {
        return $this->belongsTo(User::class, 'returned_by');
    }
}
