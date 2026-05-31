<?php

namespace App\Http\Controllers;

use App\Models\Category;
use App\Models\Product;
use App\Models\ProductBatch;
use App\Models\StockHistory;
use Carbon\Carbon;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;

class HistoryController extends Controller
{
    public function index(Request $request)
    {
        $query = StockHistory::with(['product.category', 'product.satuan', 'product.units', 'user'])->latest();

        if ($request->filled('product_id')) {
            $query->where('product_id', $request->product_id);
        }
        if ($request->filled('type')) {
            $query->where('type', $request->type);
        }
        if ($request->filled('start_date')) {
            $query->where('date', '>=', $request->start_date);
        }
        if ($request->filled('end_date')) {
            $query->where('date', '<=', $request->end_date);
        }

        $histories  = $query->paginate(20)->withQueryString();
        $products   = Product::orderBy('name')->get(['id', 'name']);
        $categories = Category::orderBy('name')->get();

        return Inertia::render('History/Index', [
            'histories'  => $histories,
            'products'   => $products,
            'categories' => $categories,
            'filters'    => $request->only(['product_id', 'type', 'start_date', 'end_date']),
        ]);
    }

    public function print(Request $request)
    {
        $query = StockHistory::with(['product.category', 'product.satuan', 'product.units', 'user'])->latest();

        if ($request->filled('product_id')) {
            $query->where('product_id', $request->product_id);
        }
        if ($request->filled('type')) {
            $query->where('type', $request->type);
        }
        if ($request->filled('start_date')) {
            $query->where('date', '>=', $request->start_date);
        }
        if ($request->filled('end_date')) {
            $query->where('date', '<=', $request->end_date);
        }

        $histories = $query->get();
        $product   = $request->filled('product_id') ? Product::find($request->product_id) : null;

        return view('history.print', [
            'histories' => $histories,
            'filters'   => $request->only(['product_id', 'type', 'start_date', 'end_date']),
            'product'   => $product
        ]);
    }

    public function adjust(Request $request)
    {
        $request->validate([
            'product_id' => 'required|exists:products,id',
            'qty'        => 'required|integer|not_in:0',
            'notes'      => 'required|string|max:500',
        ]);

        DB::transaction(function () use ($request) {
            $product   = Product::lockForUpdate()->find($request->product_id);
            $qtyBefore = $product->stock;
            $qtyAfter  = max(0, $qtyBefore + $request->qty);

            if ($request->qty > 0) {
                // Stock Opname / Penambahan (+) - create new batch
                ProductBatch::create([
                    'product_id' => $product->id,
                    'stock'      => $request->qty,
                    'cost_price' => $product->cost_price,
                ]);
            } else if ($request->qty < 0) {
                // Pengurangan (-) - deduce from batches using FIFO
                $qtyToDeduct = abs($request->qty);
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
                    $remainingQty -= $takeQty;
                }
            }

            $product->update(['stock' => $qtyAfter]);

            StockHistory::create([
                'product_id'     => $product->id,
                'type'           => 'adjust',
                'reference_type' => 'Manual',
                'reference_id'   => null,
                'qty_change'     => $request->qty,
                'qty_before'     => $qtyBefore,
                'qty_after'      => $qtyAfter,
                'notes'          => $request->notes,
                'date'           => today(),
                'user_id'        => auth()->id(),
            ]);
        });

        return back()->with('success', 'Penyesuaian stok berhasil dicatat.');
    }
}
