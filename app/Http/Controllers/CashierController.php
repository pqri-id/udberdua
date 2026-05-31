<?php

namespace App\Http\Controllers;

use App\Models\Category;
use App\Models\DailyCash;
use App\Models\Product;
use App\Models\SatuanOption;
use App\Models\ProductBatch;
use App\Models\Sale;
use App\Models\SaleItem;
use App\Models\StockHistory;
use App\Models\Transaction;
use Carbon\Carbon;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;

class CashierController extends Controller
{
    public function index(Request $request)
    {
        $categories = Category::orderBy('name')->get();
        $satuans    = SatuanOption::orderBy('name')->get();

        $products   = Product::where('active', true)
            ->where('stock', '>', 0)
            ->with(['category', 'satuan', 'units'])
            ->orderBy('name')
            ->get()
            ->map(function ($p) {
                $satuan = $p->satuan;
                $satuanType = $satuan->unit_type ?? 'piece';
                $satuanConversion = (float) ($satuan->conversion_to_base ?? 1);

                return [
                    'id'          => $p->id,
                    'name'        => $p->name,
                    'category_id' => $p->category_id,
                    'category'    => $p->category?->name,
                    'satuan_id'   => $p->satuan_id,
                    'satuan'      => $satuan?->name,
                    'satuan_type' => $satuanType,
                    'satuan_conversion' => $satuanConversion,
                    'satuan_base_unit'  => $satuan->base_unit ?? 'pcs',
                    'sell_price'  => $p->sell_price,
                    'cost_price'  => $p->cost_price,
                    'stock'       => $p->stock,
                    'formatted_stock' => $p->formatted_stock,
                    'photo'       => $p->photo ? asset('storage/' . $p->photo) : null,
                    'fractions'   => $satuan ? $satuan->fractional_options : [],
                    'units'       => $p->units->map(fn($u) => [
                        'id'               => $u->id,
                        'unit_name'        => $u->unit_name,
                        'conversion_value' => $u->conversion_value,
                        'sell_price'       => $u->sell_price,
                        'is_base'          => $u->is_base,
                    ]),
                ];
            });

        // Today's daily cash
        $dailyCash = DailyCash::where('user_id', auth()->id())
            ->whereDate('date', today())
            ->first();

        // Today's sales for this cashier
        $todaySales = Sale::where('user_id', auth()->id())
            ->whereDate('date', today())
            ->sum('total');
        $todayChange = Sale::where('user_id', auth()->id())
            ->whereDate('date', today())
            ->sum('change');

        return Inertia::render('Cashier/Index', [
            'products'    => $products,
            'categories'  => $categories,
            'satuans'     => $satuans,
            'daily_cash'  => $dailyCash,
            'today_stats' => [
                'total_sales'  => $todaySales,
                'total_change' => $todayChange,
                'current_cash' => $dailyCash
                    ? ($dailyCash->opening_cash + $todaySales)
                    : 0,
            ],
        ]);
    }

    public function checkout(Request $request)
    {
        $request->validate([
            'items'   => 'required|array|min:1',
            'items.*.product_id' => 'required|exists:products,id',
            'items.*.product_unit_id' => 'nullable|exists:product_units,id',
            'items.*.fraction_value'  => 'nullable|numeric|min:0',
            'items.*.fraction_label'  => 'nullable|string',
            'items.*.qty'        => 'required|numeric|min:0.01',
            'items.*.unit_price' => 'required|numeric|min:0',
            'payment' => 'required|numeric|min:0',
        ]);

        return DB::transaction(function () use ($request) {
            $total   = 0;
            $itemsData = [];

            foreach ($request->items as $item) {
                $product = Product::with('units')->lockForUpdate()->find($item['product_id']);

                // Calculate base quantity
                $baseQty = $this->calculateBaseQty($item, $product);

                if (!$product || $product->stock < $baseQty) {
                    throw new \Exception("Stok {$product->name} tidak mencukupi.");
                }

                $unitPrice = $item['unit_price'];
                $subtotal  = $item['qty'] * $unitPrice;
                $total    += $subtotal;

                $itemsData[] = [
                    'product'         => $product,
                    'product_unit_id' => $item['product_unit_id'] ?? null,
                    'fraction_label'  => $item['fraction_label'] ?? null,
                    'qty'             => $item['qty'],
                    'baseQty'         => $baseQty,
                    'unit_price'      => $unitPrice,
                    'subtotal'        => $subtotal,
                ];
            }

            if ($request->payment < $total) {
                throw new \Exception('Pembayaran kurang dari total belanja.');
            }

            $change = $request->payment - $total;

            // Generate invoice
            $invoiceNo = 'INV-' . date('Ymd') . '-' . str_pad(Sale::whereDate('created_at', today())->count() + 1, 4, '0', STR_PAD_LEFT);

            $sale = Sale::create([
                'invoice_no' => $invoiceNo,
                'date'       => now(),
                'total'      => $total,
                'payment'    => $request->payment,
                'change'     => $change,
                'user_id'    => auth()->id(),
                'notes'      => $request->notes ?? null,
            ]);

            foreach ($itemsData as $itemData) {
                $product   = $itemData['product'];
                $qtyBefore = $product->stock;
                $qtyToDeduct = $itemData['baseQty'];
                $qtyAfter  = $qtyBefore - $qtyToDeduct;

                // FIFO Logic to calculate exact COGS
                $exactTotalCost = 0;
                $remainingQty = $qtyToDeduct;

                $batches = ProductBatch::where('product_id', $product->id)
                    ->where('stock', '>', 0)
                    ->orderBy('created_at', 'asc')
                    ->orderBy('id', 'asc')
                    ->lockForUpdate()
                    ->get();

                foreach ($batches as $batch) {
                    if ($remainingQty <= 0) break;

                    $takeQty = min($batch->stock, $remainingQty);
                    
                    $batch->stock -= $takeQty;
                    $batch->save();

                    $exactTotalCost += ($takeQty * $batch->cost_price);
                    $remainingQty -= $takeQty;
                }

                // Failsafe fallback
                if ($remainingQty > 0) {
                    $exactTotalCost += ($remainingQty * $product->cost_price);
                }

                SaleItem::create([
                    'sale_id'         => $sale->id,
                    'product_id'      => $product->id,
                    'product_unit_id' => $itemData['product_unit_id'],
                    'fraction_label'  => $itemData['fraction_label'],
                    'qty'             => $itemData['qty'],
                    'unit_price'      => $itemData['unit_price'],
                    'subtotal'        => $itemData['subtotal'],
                    'total_cost'      => $exactTotalCost,
                ]);

                // Reduce stock
                $product->decrement('stock', $qtyToDeduct);

                // Stock history
                StockHistory::create([
                    'product_id'     => $product->id,
                    'type'           => 'out',
                    'reference_type' => 'Sale',
                    'reference_id'   => $sale->id,
                    'qty_change'     => -$qtyToDeduct,
                    'qty_before'     => $qtyBefore,
                    'qty_after'      => $qtyAfter,
                    'notes'          => 'Penjualan: ' . $invoiceNo,
                    'date'           => now(),
                    'user_id'        => auth()->id(),
                ]);
            }

            // Record cashflow income
            Transaction::create([
                'date'           => now(),
                'type'           => 'income',
                'category'       => 'Penjualan',
                'amount'         => $total,
                'reference_type' => 'Sale',
                'reference_id'   => $sale->id,
                'description'    => 'Penjualan: ' . $invoiceNo,
                'user_id'        => auth()->id(),
            ]);

            $sale->load('items.product');

            return back()->with([
                'success'       => 'Transaksi berhasil.',
                'last_sale'     => [
                    'id'         => $sale->id,
                    'invoice_no' => $sale->invoice_no,
                    'total'      => $sale->total,
                    'payment'    => $sale->payment,
                    'change'     => $sale->change,
                    'date'       => $sale->date->format('d/m/Y H:i'),
                    'items'      => $sale->items->map(fn($i) => [
                        'name'      => $i->product->name,
                        'unit_name' => $i->unit ? $i->unit->unit_name : ($i->product->satuan ? $i->product->satuan->name : ''),
                        'qty'       => $i->qty,
                        'unit_price'=> $i->unit_price,
                        'subtotal'  => $i->subtotal,
                    ]),
                ],
            ]);
        });
    }

    /**
     * Calculate base quantity from item data.
     * Supports: fraction_value (for mass/volume/length), product_unit_id (for piece units OR bulk/grosir mass units), or raw qty.
     *
     * For mass/volume/length products, the base unit is ALWAYS the smallest unit
     * (gram, ml, cm). So:
     *   - 1 Kg gula (satuan=Kg, conv=1000)          → 1000 gram
     *   - 1 Karung gula (unit conv=50, satuan=Kg)   → 50 × 1000 = 50.000 gram
     *   - ½ Kg gula (fraction_value=500)             → 500 gram
     */
    private function calculateBaseQty(array $item, Product $product): float
    {
        $qty = (float) $item['qty'];
        $satuan = $product->satuan;
        $satuanConv = (float) ($satuan?->conversion_to_base ?? 1);
        $satuanType = $satuan?->unit_type ?? 'piece';

        // 1. fraction_value is already in base units (grams/ml/cm)
        if (!empty($item['fraction_value'])) {
            return $qty * (float) $item['fraction_value'];
        }

        // 2. product_unit_id: grosir unit like Karung=50Kg or Dus=40pcs
        if (!empty($item['product_unit_id'])) {
            $unit = $product->units->where('id', $item['product_unit_id'])->first();
            if ($unit) {
                $unitConv = (float) $unit->conversion_value;
                // For mass/volume/length: unit conv is in satuan units (e.g. Kg),
                // so multiply by satuan's own conversion_to_base (e.g. 1000 g/Kg)
                if ($satuanType !== 'piece') {
                    return $qty * $unitConv * $satuanConv;
                }
                return $qty * $unitConv;
            }
        }

        // 3. No unit/fraction: qty is in the product's satuan (e.g. 1 Kg)
        if ($satuanType !== 'piece') {
            return $qty * $satuanConv;
        }

        // 4. Default piece: qty already in base units
        return $qty;
    }

    public function saveDailyCash(Request $request)
    {
        $request->validate([
            'opening_cash' => 'required|numeric|min:0',
        ]);

        DailyCash::updateOrCreate(
            ['user_id' => auth()->id(), 'date' => today()],
            ['opening_cash' => $request->opening_cash]
        );

        return back()->with('success', 'Kas harian berhasil disimpan.');
    }

    public function printReceipt(Sale $sale)
    {
        $sale->load(['user', 'items.product', 'items.product.satuan', 'items.unit']);
        
        return view('kasir.receipt', [
            'sale' => $sale,
            'storeName' => config('app.name', 'Toko Ud Berdua'),
        ]);
    }
}
