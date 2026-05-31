<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Product extends Model
{
    protected $fillable = [
        'name', 'barcode', 'category_id', 'satuan_id', 'description',
        'cost_price', 'sell_price', 'stock', 'photo', 'active', 'pcs_per_package'
    ];

    protected $casts = [
        'cost_price' => 'decimal:2',
        'sell_price' => 'decimal:2',
        'stock'      => 'decimal:2',
        'active'     => 'boolean',
    ];

    protected $appends = ['formatted_stock'];

    public function getFormattedStockAttribute()
    {
        if (!$this->satuan) return $this->stock . ' pcs';

        return SatuanOption::formatStock(
            (float)$this->stock,
            $this->satuan->unit_type ?? 'piece',
            $this->satuan->base_unit ?? 'pcs',
            $this->relationLoaded('units') && $this->units ? $this->units->toArray() : []
        );
    }

    public function category(): BelongsTo
    {
        return $this->belongsTo(Category::class);
    }

    public function satuan(): BelongsTo
    {
        return $this->belongsTo(SatuanOption::class, 'satuan_id');
    }

    public function saleItems(): HasMany
    {
        return $this->hasMany(SaleItem::class);
    }

    public function purchaseItems(): HasMany
    {
        return $this->hasMany(PurchaseItem::class);
    }

    public function stockHistories(): HasMany
    {
        return $this->hasMany(StockHistory::class);
    }

    public function units(): HasMany
    {
        return $this->hasMany(ProductUnit::class);
    }
}
