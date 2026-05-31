<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use App\Models\Category;
use App\Models\SatuanOption;
use App\Models\Product;
use App\Models\ProductUnit;
use App\Models\Purchase;
use App\Models\PurchaseItem;
use App\Models\ProductBatch;
use App\Models\Sale;
use App\Models\SaleItem;
use App\Models\Transaction;
use App\Models\StockHistory;
use Carbon\Carbon;

class SampleDataSeeder extends Seeder
{
    public function run(): void
    {
        // Get some existing categories
        $makanan = Category::where('name', 'Makanan')->first() ?? Category::firstOrCreate(['name' => 'Makanan']);
        $minuman = Category::where('name', 'Minuman')->first() ?? Category::firstOrCreate(['name' => 'Minuman']);
        $sembako = Category::where('name', 'Sembako')->first() ?? Category::firstOrCreate(['name' => 'Sembako']);

        // Get some existing satuans
        $pcs = SatuanOption::where('name', 'Pcs')->first();
        $kg = SatuanOption::where('name', 'Kg')->first();
        $gram = SatuanOption::where('name', 'Gram')->first();
        $renteng = SatuanOption::where('name', 'Renteng')->first();

        // 1. Create Products
        $product1 = Product::updateOrCreate(
            ['barcode' => '8999999011111'],
            [
                'name' => 'Indomie Goreng',
                'category_id' => $makanan->id,
                'satuan_id' => $pcs->id,
                'cost_price' => 3000,
                'sell_price' => 3500,
                'stock' => 0, // Starts at 0, will be filled by purchase
                'active' => true,
            ]
        );

        $product2 = Product::updateOrCreate(
            ['barcode' => '8999999022222'],
            [
                'name' => 'Gula Pasir Kemasan',
                'category_id' => $sembako->id,
                'satuan_id' => $gram->id, // base unit
                'cost_price' => 14, // Rp 14 / per gram
                'sell_price' => 16, // Rp 16 / per gram
                'stock' => 0,
                'active' => true,
                'is_weighable' => true,
            ]
        );

        $product3 = Product::updateOrCreate(
            ['barcode' => '8999999033333'],
            [
                'name' => 'Kopi Kapal Api',
                'category_id' => $minuman->id,
                'satuan_id' => $pcs->id,
                'cost_price' => 1000,
                'sell_price' => 1500,
                'stock' => 0,
                'active' => true,
            ]
        );

        // Product Units (Renteng for Kopi)
        ProductUnit::updateOrCreate(
            ['product_id' => $product3->id, 'unit_name' => 'Renteng'],
            ['conversion_value' => 10, 'sell_price' => 15000, 'is_base' => false] // 1 renteng = 10 pcs
        );

        // 2. Purchases (Restock)
        // Purchase 1: Indomie and Kopi
        $purchase1 = Purchase::create([
            'invoice_no' => 'INV-PUR-001',
            'date' => Carbon::now()->subDays(2),
            'supplier' => 'Agen Sembako Makmur',
            'total' => (3000 * 40) + (1000 * 50), // 40 indomie + 50 kopi (5 renteng)
            'user_id' => 1,
        ]);

        PurchaseItem::create([
            'purchase_id' => $purchase1->id,
            'product_id' => $product1->id,
            'qty' => 40,
            'unit_price' => 3000,
            'subtotal' => 120000,
        ]);
        
        // Add batch and stock for product 1
        ProductBatch::create([
            'product_id' => $product1->id,
            'stock'      => 40,
            'cost_price' => 3000,
        ]);
        $product1->increment('stock', 40);
        StockHistory::create([
            'product_id' => $product1->id,
            'type' => 'in',
            'reference_type' => 'App\Models\Purchase',
            'reference_id' => $purchase1->id,
            'qty_change' => 40,
            'qty_before' => 0,
            'qty_after' => 40,
            'date' => clone $purchase1->date,
        ]);

        PurchaseItem::create([
            'purchase_id' => $purchase1->id,
            'product_id' => $product3->id,
            'qty' => 50, // base unit
            'unit_price' => 1000,
            'subtotal' => 50000,
        ]);

        ProductBatch::create([
            'product_id' => $product3->id,
            'stock'      => 50,
            'cost_price' => 1000,
        ]);
        $product3->increment('stock', 50);
        StockHistory::create([
            'product_id' => $product3->id,
            'type' => 'in',
            'reference_type' => 'App\Models\Purchase',
            'reference_id' => $purchase1->id,
            'qty_change' => 50,
            'qty_before' => 0,
            'qty_after' => 50,
            'date' => clone $purchase1->date,
        ]);
        
        // Purchase 2: Gula
        $purchase2 = Purchase::create([
            'invoice_no' => 'INV-PUR-002',
            'date' => Carbon::now()->subDays(1),
            'supplier' => 'Distributor Gula',
            'total' => 14 * 50000, // 50kg gula (50,000 gram)
            'user_id' => 1,
        ]);

        PurchaseItem::create([
             'purchase_id' => $purchase2->id,
             'product_id' => $product2->id,
             'qty' => 50000, // gram
             'unit_price' => 14, 
             'subtotal' => 700000,
             'fraction_value' => 1000, // beli per kg sebenarnya
        ]);

        ProductBatch::create([
            'product_id' => $product2->id,
            'stock'      => 50000,
            'cost_price' => 14,
        ]);
        $product2->increment('stock', 50000);
        StockHistory::create([
            'product_id' => $product2->id,
            'type' => 'in',
            'reference_type' => 'App\Models\Purchase',
            'reference_id' => $purchase2->id,
            'qty_change' => 50000,
            'qty_before' => 0,
            'qty_after' => 50000,
            'date' => clone $purchase2->date,
        ]);


        // 3. Sales
        // Sale 1: 5 Indomie, 1/2 Kg Gula
        $sale1 = Sale::create([
            'invoice_no' => 'INV-SAL-001',
            'date' => Carbon::now(),
            'total' => (3500 * 5) + (16 * 500), // 17500 + 8000 = 25500
            'payment' => 30000,
            'change' => 4500,
            'user_id' => 1,
        ]);

        SaleItem::create([
            'sale_id' => $sale1->id,
            'product_id' => $product1->id,
            'qty' => 5, // 5 pcs
            'unit_price' => 3500,
            'subtotal' => 17500,
            'total_cost' => 3000 * 5,
        ]);
        
        $batch1 = ProductBatch::where('product_id', $product1->id)->where('stock', '>', 0)->first();
        $batch1->decrement('stock', 5);
        $product1->decrement('stock', 5);
        StockHistory::create([
            'product_id' => $product1->id,
            'type' => 'out',
            'reference_type' => 'App\Models\Sale',
            'reference_id' => $sale1->id,
            'qty_change' => -5,
            'qty_before' => 40,
            'qty_after' => 35,
            'date' => clone $sale1->date,
        ]);

        SaleItem::create([
            'sale_id' => $sale1->id,
            'product_id' => $product2->id,
            'qty' => 500, // 500 gram (1/2 kg)
            'unit_price' => 16,
            'subtotal' => 8000,
            'total_cost' => 14 * 500,
            'fraction_value' => 500,
        ]);

        $batch2 = ProductBatch::where('product_id', $product2->id)->where('stock', '>', 0)->first();
        $batch2->decrement('stock', 500);
        $product2->decrement('stock', 500);
        StockHistory::create([
            'product_id' => $product2->id,
            'type' => 'out',
            'reference_type' => 'App\Models\Sale',
            'reference_id' => $sale1->id,
            'qty_change' => -500,
            'qty_before' => 50000,
            'qty_after' => 49500,
            'date' => clone $sale1->date,
        ]);

        // Sale 2: 1 renteng Kopi (10 pcs) + 2 pcs kopi = 12 pcs kopi
        $sale2 = Sale::create([
            'invoice_no' => 'INV-SAL-002',
            'date' => Carbon::now(),
            'total' => 1500 * 12, // 18000
            'payment' => 20000,
            'change' => 2000,
            'user_id' => 1,
        ]);

        SaleItem::create([
            'sale_id' => $sale2->id,
            'product_id' => $product3->id,
            'qty' => 12, 
            'unit_price' => 1500,
            'subtotal' => 18000,
            'total_cost' => 1000 * 12,
        ]);

        $batch3 = ProductBatch::where('product_id', $product3->id)->where('stock', '>', 0)->first();
        $batch3->decrement('stock', 12);
        $product3->decrement('stock', 12);
        StockHistory::create([
            'product_id' => $product3->id,
            'type' => 'out',
            'reference_type' => 'App\Models\Sale',
            'reference_id' => $sale2->id,
            'qty_change' => -12,
            'qty_before' => 50,
            'qty_after' => 38,
            'date' => clone $sale2->date,
        ]);
        
        // Income transactions from sales
        Transaction::create(['date' => Carbon::now(), 'type' => 'income', 'category' => 'Penjualan', 'amount' => $sale1->total, 'reference_type' => 'App\Models\Sale', 'reference_id' => $sale1->id, 'user_id' => 1]);
        Transaction::create(['date' => Carbon::now(), 'type' => 'income', 'category' => 'Penjualan', 'amount' => $sale2->total, 'reference_type' => 'App\Models\Sale', 'reference_id' => $sale2->id, 'user_id' => 1]);
        
        // Expense transaction from purchases
        Transaction::create(['date' => clone $purchase1->date, 'type' => 'expense', 'category' => 'Pembelian Stok', 'amount' => $purchase1->total, 'reference_type' => 'App\Models\Purchase', 'reference_id' => $purchase1->id, 'user_id' => 1]);
        Transaction::create(['date' => clone $purchase2->date, 'type' => 'expense', 'category' => 'Pembelian Stok', 'amount' => $purchase2->total, 'reference_type' => 'App\Models\Purchase', 'reference_id' => $purchase2->id, 'user_id' => 1]);
    }
}

