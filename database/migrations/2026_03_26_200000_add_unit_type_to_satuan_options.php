<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    public function up(): void
    {
        // Add unit_type and conversion_to_base to satuan_options
        Schema::table('satuan_options', function (Blueprint $table) {
            $table->string('unit_type')->default('countable')->after('name'); // weight, volume, length, countable
            $table->string('base_unit')->nullable()->after('unit_type');     // gram, ml, cm, pcs
            $table->decimal('conversion_to_base', 14, 4)->default(1)->after('base_unit'); // e.g. Kg = 1000 (gram)
        });

        // Add pcs_per_package to products for countable items (Dus=40pcs, Renteng=12pcs)
        Schema::table('products', function (Blueprint $table) {
            $table->integer('pcs_per_package')->default(1)->after('is_weighable');
        });

        // Seed the unit type info
        $unitMap = [
            'Pcs'     => ['unit_type' => 'countable', 'base_unit' => 'pcs', 'conversion_to_base' => 1],
            'Kg'      => ['unit_type' => 'weight',    'base_unit' => 'g',   'conversion_to_base' => 1000],
            'Gram'    => ['unit_type' => 'weight',    'base_unit' => 'g',   'conversion_to_base' => 1],
            'Liter'   => ['unit_type' => 'volume',    'base_unit' => 'ml',  'conversion_to_base' => 1000],
            'Ml'      => ['unit_type' => 'volume',    'base_unit' => 'ml',  'conversion_to_base' => 1],
            'Box'     => ['unit_type' => 'countable', 'base_unit' => 'pcs', 'conversion_to_base' => 1],
            'Dus'     => ['unit_type' => 'countable', 'base_unit' => 'pcs', 'conversion_to_base' => 1],
            'Renteng' => ['unit_type' => 'countable', 'base_unit' => 'pcs', 'conversion_to_base' => 1],
            'Pack'    => ['unit_type' => 'countable', 'base_unit' => 'pcs', 'conversion_to_base' => 1],
            'Meter'   => ['unit_type' => 'length',    'base_unit' => 'cm',  'conversion_to_base' => 100],
        ];

        foreach ($unitMap as $name => $data) {
            DB::table('satuan_options')
                ->where('name', $name)
                ->update($data);
        }
    }

    public function down(): void
    {
        Schema::table('products', function (Blueprint $table) {
            $table->dropColumn('pcs_per_package');
        });

        Schema::table('satuan_options', function (Blueprint $table) {
            $table->dropColumn(['unit_type', 'base_unit', 'conversion_to_base']);
        });
    }
};
