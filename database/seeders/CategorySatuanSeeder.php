<?php

namespace Database\Seeders;

use App\Models\Category;
use App\Models\SatuanOption;
use Illuminate\Database\Seeder;

class CategorySatuanSeeder extends Seeder
{
    public function run(): void
    {
        $categories = ['Sembako', 'Plastik', 'Karung', 'Makanan', 'Minuman'];

        foreach ($categories as $name) {
            Category::firstOrCreate(['name' => $name]);
        }

        // Satuan with unit_type, base_unit, and conversion_to_base
        $satuans = [
            ['name' => 'Pcs',     'unit_type' => 'piece',  'base_unit' => 'pcs', 'conversion_to_base' => 1],
            ['name' => 'Kg',      'unit_type' => 'mass',   'base_unit' => 'g',   'conversion_to_base' => 1000],
            ['name' => 'Gram',    'unit_type' => 'mass',   'base_unit' => 'g',   'conversion_to_base' => 1],
            ['name' => 'Ons',     'unit_type' => 'mass',   'base_unit' => 'g',   'conversion_to_base' => 100],
            ['name' => 'Liter',   'unit_type' => 'volume', 'base_unit' => 'ml',  'conversion_to_base' => 1000],
            ['name' => 'Ml',      'unit_type' => 'volume', 'base_unit' => 'ml',  'conversion_to_base' => 1],
            ['name' => 'Meter',   'unit_type' => 'length', 'base_unit' => 'cm',  'conversion_to_base' => 100],
            ['name' => 'Cm',      'unit_type' => 'length', 'base_unit' => 'cm',  'conversion_to_base' => 1],
            ['name' => 'Box',     'unit_type' => 'piece',  'base_unit' => 'pcs', 'conversion_to_base' => 1],
            ['name' => 'Dus',     'unit_type' => 'piece',  'base_unit' => 'pcs', 'conversion_to_base' => 1],
            ['name' => 'Renteng', 'unit_type' => 'piece',  'base_unit' => 'pcs', 'conversion_to_base' => 1],
            ['name' => 'Pack',    'unit_type' => 'piece',  'base_unit' => 'pcs', 'conversion_to_base' => 1],
            ['name' => 'Lusin',   'unit_type' => 'piece',  'base_unit' => 'pcs', 'conversion_to_base' => 1],
            ['name' => 'Botol',   'unit_type' => 'piece',  'base_unit' => 'pcs', 'conversion_to_base' => 1],
            ['name' => 'Kaleng',  'unit_type' => 'piece',  'base_unit' => 'pcs', 'conversion_to_base' => 1],
            ['name' => 'Sachet',  'unit_type' => 'piece',  'base_unit' => 'pcs', 'conversion_to_base' => 1],
            ['name' => 'Bungkus', 'unit_type' => 'piece',  'base_unit' => 'pcs', 'conversion_to_base' => 1],
            ['name' => 'Karung',  'unit_type' => 'piece',  'base_unit' => 'pcs', 'conversion_to_base' => 1],
            ['name' => 'Ikat',    'unit_type' => 'piece',  'base_unit' => 'pcs', 'conversion_to_base' => 1],
        ];

        foreach ($satuans as $s) {
            SatuanOption::updateOrCreate(
                ['name' => $s['name']],
                [
                    'unit_type'         => $s['unit_type'],
                    'base_unit'         => $s['base_unit'],
                    'conversion_to_base' => $s['conversion_to_base'],
                ]
            );
        }
    }
}
