<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class ProductUnit extends Model
{
    protected $fillable = [
        'product_id', 'unit_name', 'conversion_value', 'sell_price', 'is_base'
    ];

    protected $casts = [
        'conversion_value' => 'decimal:2',
        'sell_price'       => 'decimal:2',
        'is_base'          => 'boolean',
    ];

    public function product(): BelongsTo
    {
        return $this->belongsTo(Product::class);
    }
}
