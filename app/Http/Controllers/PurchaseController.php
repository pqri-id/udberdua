<?php

namespace App\Http\Controllers;

use App\Models\Category;
use App\Models\Product;
use App\Models\ProductBatch;
use App\Models\Purchase;
use App\Models\PurchaseItem;
use App\Models\StockHistory;
use App\Models\Transaction;
use Carbon\Carbon;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;

class PurchaseController extends Controller
{
    public function index(Request $request)
    {
        $query = Purchase::with(['items.product', 'items.unit', 'user'])->latest();

        if ($request->filled('search')) {
            $query->where('invoice_no', 'like', '%' . $request->search . '%')
                  ->orWhere('supplier', 'like', '%' . $request->search . '%');
        }

        $purchases = $query->paginate(15)->withQueryString();

        $products = Product::where('active', true)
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
                    'category'    => $p->category,
                    'satuan'      => $satuan,
                    'satuan_type' => $satuanType,
                    'satuan_conversion' => $satuanConversion,
                    'satuan_base_unit'  => $satuan->base_unit ?? 'pcs',
                    'sell_price'  => $p->sell_price,
                    'cost_price'  => $p->cost_price,
                    'stock'       => $p->stock,
                    'formatted_stock' => $p->formatted_stock,
                    'fractions'   => $satuan ? $satuan->fractional_options : [],
                    'units'       => $p->units->map(fn($u) => [
                        'id'               => $u->id,
                        'unit_name'        => $u->unit_name,
                        'conversion_value' => $u->conversion_value,
                        'sell_price'       => $u->sell_price,
                    ]),
                ];
            });

        return Inertia::render('Purchases/Index', [
            'purchases' => $purchases,
            'products'  => $products,
            'filters'   => $request->only(['search']),
        ]);
    }

    public function store(Request $request)
    {
        $request->validate([
            'supplier'  => 'nullable|string|max:255',
            'date'      => 'required|date',
            'notes'     => 'nullable|string',
            'items'     => 'required|array|min:1',
            'items.*.product_id' => 'required|exists:products,id',
            'items.*.product_unit_id' => 'nullable|exists:product_units,id',
            'items.*.fraction_value'  => 'nullable|numeric|min:0',
            'items.*.fraction_label'  => 'nullable|string',
            'items.*.qty'        => 'required|numeric|min:0.01',
            'items.*.unit_price' => 'required|numeric|min:0',
        ]);

        DB::transaction(function () use ($request) {
            $total     = 0;
            $itemsData = [];

            foreach ($request->items as $item) {
                $subtotal    = $item['qty'] * $item['unit_price'];
                $total      += $subtotal;
                $itemsData[] = [
                    'product_id' => $item['product_id'],
                    'product_unit_id' => $item['product_unit_id'] ?? null,
                    'fraction_value'  => $item['fraction_value'] ?? null,
                    'fraction_label'  => $item['fraction_label'] ?? null,
                    'qty'        => $item['qty'],
                    'unit_price' => $item['unit_price'],
                    'subtotal'   => $subtotal,
                ];
            }

            // Generate invoice number
            $invoiceNo = 'PO-' . date('Ymd') . '-' . str_pad(Purchase::whereDate('created_at', today())->count() + 1, 4, '0', STR_PAD_LEFT);

            $purchase = Purchase::create([
                'invoice_no' => $invoiceNo,
                'date'       => $request->date,
                'supplier'   => $request->supplier,
                'notes'      => $request->notes,
                'total'      => $total,
                'user_id'    => auth()->id(),
            ]);

            // Create purchase items and update stock
            foreach ($itemsData as $itemData) {
                $product = Product::with(['units', 'satuan'])->find($itemData['product_id']);

                // Calculate base quantity
                $baseQty = $this->calculateBaseQty($itemData, $product);

                PurchaseItem::create([
                    'purchase_id'     => $purchase->id,
                    'product_id'      => $itemData['product_id'],
                    'product_unit_id' => $itemData['product_unit_id'],
                    'fraction_label'  => $itemData['fraction_label'],
                    'qty'             => $itemData['qty'],
                    'unit_price'      => $itemData['unit_price'],
                    'subtotal'        => $itemData['subtotal'],
                ]);

                $baseUnitPrice = $baseQty > 0 ? ($itemData['subtotal'] / $baseQty) : 0;

                $qtyBefore = $product->stock;
                $qtyAfter  = $qtyBefore + $baseQty;

                // Update stock
                $product->stock = $qtyAfter;
                
                // Update cost_price if provided
                if ($baseUnitPrice > 0) {
                    $product->cost_price = $baseUnitPrice;
                }
                $product->save();

                // Add to Product Batch for FIFO tracking
                ProductBatch::create([
                    'product_id' => $product->id,
                    'stock'      => $baseQty,
                    'cost_price' => $baseUnitPrice > 0 ? $baseUnitPrice : $product->cost_price,
                ]);

                // Record stock history
                StockHistory::create([
                    'product_id'     => $product->id,
                    'type'           => 'in',
                    'reference_type' => 'Purchase',
                    'reference_id'   => $purchase->id,
                    'qty_change'     => $baseQty,
                    'qty_before'     => $qtyBefore,
                    'qty_after'      => $qtyAfter,
                    'notes'          => 'Pembelian: ' . $purchase->invoice_no,
                    'date'           => $request->date,
                    'user_id'        => auth()->id(),
                ]);
            }

            // Record cashflow as expense
            Transaction::create([
                'date'           => $request->date,
                'type'           => 'expense',
                'category'       => 'Pembelian Barang',
                'amount'         => $total,
                'reference_type' => 'Purchase',
                'reference_id'   => $purchase->id,
                'description'    => 'Pembelian: ' . $purchase->invoice_no . ($request->supplier ? ' dari ' . $request->supplier : ''),
                'user_id'        => auth()->id(),
            ]);
        });

        return redirect()->route('purchases.index')->with('success', 'Pembelian berhasil dicatat dan stok diperbarui.');
    }

    /**
     * Calculate base quantity from item data.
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

    public function show(Purchase $purchase)
    {
        $purchase->load(['items.product.category', 'items.product.satuan', 'items.unit', 'user']);
        return Inertia::render('Purchases/Show', [
            'purchase' => $purchase,
        ]);
    }

    public function storeExpense(Request $request)
    {
        $data = $request->validate([
            'date'        => 'required|date',
            'category'    => 'required|string',
            'amount'      => 'required|numeric|min:1',
            'description' => 'nullable|string'
        ]);

        \App\Models\Transaction::create([
            'type'        => 'expense',
            'category'    => $data['category'],
            'amount'      => $data['amount'],
            'date'        => $data['date'],
            'description' => $data['description']
        ]);

        return back()->with('success', 'Pengeluaran operasional berhasil dicatat.');
    }
}
