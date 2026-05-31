<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        // 1. Create product_units table
        Schema::create('product_units', function (Blueprint $table) {
            $table->id();
            $table->foreignId('product_id')->constrained('products')->cascadeOnDelete();
            $table->string('unit_name');
            $table->decimal('conversion_value', 14, 2)->default(1);
            $table->decimal('sell_price', 14, 2)->default(0);
            $table->boolean('is_base')->default(false);
            $table->timestamps();
        });

        // 2. Change columns to decimal in products, purchase_items, sale_items, stock_histories
        // We use change() assuming Laravel 11 or doctrine/dbal installed.
        Schema::table('products', function (Blueprint $table) {
            $table->decimal('stock', 14, 2)->default(0)->change();
        });

        Schema::table('purchase_items', function (Blueprint $table) {
            $table->decimal('qty', 14, 2)->default(1)->change();
            $table->foreignId('product_unit_id')->nullable()->constrained('product_units')->nullOnDelete();
        });

        Schema::table('sale_items', function (Blueprint $table) {
            $table->decimal('qty', 14, 2)->default(1)->change();
            $table->foreignId('product_unit_id')->nullable()->constrained('product_units')->nullOnDelete();
        });

        Schema::table('stock_histories', function (Blueprint $table) {
            $table->decimal('qty_change', 14, 2)->change();
            $table->decimal('qty_before', 14, 2)->default(0)->change();
            $table->decimal('qty_after', 14, 2)->default(0)->change();
        });

        Schema::table('product_batches', function (Blueprint $table) {
            $table->decimal('stock', 14, 2)->default(0)->change();
        });
    }

    public function down(): void
    {
        Schema::table('product_batches', function (Blueprint $table) {
            $table->integer('stock')->default(0)->change();
        });

        Schema::table('stock_histories', function (Blueprint $table) {
            $table->integer('qty_change')->change();
            $table->integer('qty_before')->default(0)->change();
            $table->integer('qty_after')->default(0)->change();
        });

        Schema::table('sale_items', function (Blueprint $table) {
            $table->dropForeign(['product_unit_id']);
            $table->dropColumn('product_unit_id');
            $table->integer('qty')->default(1)->change();
        });

        Schema::table('purchase_items', function (Blueprint $table) {
            $table->dropForeign(['product_unit_id']);
            $table->dropColumn('product_unit_id');
            $table->integer('qty')->default(1)->change();
        });

        Schema::table('products', function (Blueprint $table) {
            $table->integer('stock')->default(0)->change();
        });

        Schema::dropIfExists('product_units');
    }
};
