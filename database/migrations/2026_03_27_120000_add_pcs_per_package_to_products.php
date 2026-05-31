<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    public function up(): void
    {
        // Add pcs_per_package to products for countable items (e.g. 1 Dus = 40 pcs)
        if (!Schema::hasColumn('products', 'pcs_per_package')) {
            Schema::table('products', function (Blueprint $table) {
                $table->integer('pcs_per_package')->default(1)->after('is_weighable');
            });
        }

        // Fix fractional satuan records to have proper unit_type and conversion_to_base
        $fracFixes = [
            '1/2 Kg'    => ['unit_type' => 'mass',   'base_unit' => 'g',  'conversion_to_base' => 500],
            '1/4 Kg'    => ['unit_type' => 'mass',   'base_unit' => 'g',  'conversion_to_base' => 250],
            '1/2 L'     => ['unit_type' => 'volume', 'base_unit' => 'ml', 'conversion_to_base' => 500],
            '1/4 L'     => ['unit_type' => 'volume', 'base_unit' => 'ml', 'conversion_to_base' => 250],
            '1/2 Meter' => ['unit_type' => 'length', 'base_unit' => 'cm', 'conversion_to_base' => 50],
            '1/4 Meter' => ['unit_type' => 'length', 'base_unit' => 'cm', 'conversion_to_base' => 25],
        ];

        foreach ($fracFixes as $name => $data) {
            DB::table('satuan_options')
                ->where('name', $name)
                ->update($data);
        }
    }

    public function down(): void
    {
        if (Schema::hasColumn('products', 'pcs_per_package')) {
            Schema::table('products', function (Blueprint $table) {
                $table->dropColumn('pcs_per_package');
            });
        }
    }
};
