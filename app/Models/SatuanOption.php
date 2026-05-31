<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class SatuanOption extends Model
{
    protected $fillable = ['name', 'unit_type', 'base_unit', 'conversion_to_base'];

    protected $casts = [
        'conversion_to_base' => 'decimal:4',
    ];

    public function products()
    {
        return $this->hasMany(Product::class, 'satuan_id');
    }

    /**
     * Get fractional unit options based on unit_type.
     * Used for kasir & purchase UI to show chip buttons (1Kg, ½Kg, ¼Kg, etc.)
     */
    public function getFractionalOptionsAttribute(): array
    {
        $conv = (float) ($this->conversion_to_base ?: 1);

        return match ($this->unit_type) {
            'mass' => [
                ['label' => '1 ' . $this->name, 'value' => $conv],
                ['label' => '½ ' . $this->name, 'value' => $conv / 2],
                ['label' => '¼ ' . $this->name, 'value' => $conv / 4],
                ['label' => '1 Ons (100g)', 'value' => 100],
                ['label' => 'Per Gram', 'value' => 1],
            ],
            'volume' => [
                ['label' => '1 ' . $this->name, 'value' => $conv],
                ['label' => '½ ' . $this->name, 'value' => $conv / 2],
                ['label' => '¼ ' . $this->name, 'value' => $conv / 4],
                ['label' => 'Per Ml', 'value' => 1],
            ],
            'length' => [
                ['label' => '1 ' . $this->name, 'value' => $conv],
                ['label' => '½ ' . $this->name, 'value' => $conv / 2],
                ['label' => '¼ ' . $this->name, 'value' => $conv / 4],
                ['label' => 'Per Cm', 'value' => 1],
            ],
            default => [],
        };
    }

    /**
     * Format a raw stock amount (in base units) to human-readable string.
     * e.g. 2500 grams → "2 Kg 500 g", 45 pcs with Dus(40) → "1 Dus 5 Pcs"
     */
    public static function formatStock(float $stock, string $unitType, string $baseUnit, array $productUnits = []): string
    {
        if ($stock <= 0) return '0 ' . $baseUnit;

        return match ($unitType) {
            'mass' => self::formatMass($stock),
            'volume' => self::formatVolume($stock),
            'length' => self::formatLength($stock),
            default => self::formatPiece($stock, $baseUnit, $productUnits),
        };
    }

    private static function formatMass(float $grams): string
    {
        if ($grams >= 1000) {
            $kg = floor($grams / 1000);
            $g  = round($grams - ($kg * 1000));
            return $g > 0 ? "{$kg} Kg {$g} g" : "{$kg} Kg";
        }
        return round($grams) . ' g';
    }

    private static function formatVolume(float $ml): string
    {
        if ($ml >= 1000) {
            $l  = floor($ml / 1000);
            $m  = round($ml - ($l * 1000));
            return $m > 0 ? "{$l} L {$m} ml" : "{$l} L";
        }
        return round($ml) . ' ml';
    }

    private static function formatLength(float $cm): string
    {
        if ($cm >= 100) {
            $m = floor($cm / 100);
            $c = round($cm - ($m * 100));
            return $c > 0 ? "{$m} m {$c} cm" : "{$m} m";
        }
        return round($cm) . ' cm';
    }

    private static function formatPiece(float $stock, string $baseUnit, array $productUnits = []): string
    {
        $parts = [];
        $remaining = $stock;

        // Sort units by conversion_value descending
        usort($productUnits, fn($a, $b) => ($b['conversion_value'] ?? 0) <=> ($a['conversion_value'] ?? 0));

        foreach ($productUnits as $unit) {
            $conv = (float) ($unit['conversion_value'] ?? 0);
            if ($conv > 1 && $remaining >= $conv) {
                $qty = floor($remaining / $conv);
                $parts[] = $qty . ' ' . ($unit['unit_name'] ?? '');
                $remaining -= $qty * $conv;
            }
        }

        if ($remaining > 0 || empty($parts)) {
            $parts[] = round($remaining) . ' ' . ucfirst($baseUnit);
        }

        return implode(' ', $parts);
    }
}
