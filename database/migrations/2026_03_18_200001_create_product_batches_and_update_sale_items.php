<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('product_batches', function (Blueprint $table) {
            $table->id();
            $table->foreignId('product_id')->constrained('products')->cascadeOnDelete();
            $table->integer('stock'); // Available stock in this batch
            $table->decimal('cost_price', 15, 2);
            $table->timestamps();
        });

        Schema::table('sale_items', function (Blueprint $table) {
            $table->decimal('total_cost', 15, 2)->default(0)->after('subtotal');
        });

        // Initialize batches for existing products to prevent errors
        $products = DB::table('products')->where('stock', '>', 0)->get();
        foreach ($products as $p) {
            DB::table('product_batches')->insert([
                'product_id' => $p->id,
                'stock' => $p->stock,
                'cost_price' => $p->cost_price ?? 0,
                'created_at' => now(),
                'updated_at' => now(),
            ]);
        }

        // Initialize old sales COGS using current product cost
        $saleItems = DB::table('sale_items')->get();
        foreach ($saleItems as $item) {
            $costPrice = DB::table('products')->where('id', $item->product_id)->value('cost_price') ?? 0;
            DB::table('sale_items')->where('id', $item->id)->update([
                'total_cost' => $costPrice * $item->qty
            ]);
        }
    }

    public function down(): void
    {
        Schema::dropIfExists('product_batches');
        Schema::table('sale_items', function (Blueprint $table) {
            $table->dropColumn('total_cost');
        });
    }
};
