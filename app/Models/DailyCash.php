<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class DailyCash extends Model
{
    protected $table = 'daily_cash';

    protected $fillable = [
        'date', 'opening_cash', 'total_sales', 'total_change', 'closing_cash', 'user_id'
    ];

    protected $casts = [
        'date'         => 'date',
        'opening_cash' => 'decimal:2',
        'total_sales'  => 'decimal:2',
        'total_change' => 'decimal:2',
        'closing_cash' => 'decimal:2',
    ];

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }
}
