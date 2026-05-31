<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class StockHistory extends Model
{
    protected $fillable = [
        'product_id', 'type', 'reference_type', 'reference_id',
        'qty_change', 'qty_before', 'qty_after', 'notes', 'date', 'user_id'
    ];

    protected $casts = [
        'date' => 'date',
        'qty_change' => 'decimal:2',
        'qty_before' => 'decimal:2',
        'qty_after' => 'decimal:2',
    ];

    protected $appends = [
        'formatted_qty_change_abs',
        'formatted_qty_before',
        'formatted_qty_after'
    ];

    public function getFormattedQtyChangeAbsAttribute()
    {
        return $this->formatStockValue(abs($this->qty_change));
    }

    public function getFormattedQtyBeforeAttribute()
    {
        return $this->formatStockValue($this->qty_before);
    }

    public function getFormattedQtyAfterAttribute()
    {
        return $this->formatStockValue($this->qty_after);
    }

    private function formatStockValue($qty)
    {
        $product = $this->product;
        if (!$product || !$product->satuan) {
            return floatval($qty) . ' pcs';
        }

        if ($qty == 0) {
            return '0 ' . ucfirst($product->satuan->base_unit ?? 'pcs');
        }

        return SatuanOption::formatStock(
            (float)$qty,
            $product->satuan->unit_type ?? 'piece',
            $product->satuan->base_unit ?? 'pcs',
            $product->relationLoaded('units') && $product->units ? $product->units->toArray() : []
        );
    }

    public function product(): BelongsTo
    {
        return $this->belongsTo(Product::class);
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }
}
