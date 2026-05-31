<?php

namespace App\Http\Controllers;

use App\Models\Category;
use App\Models\Product;
use App\Models\SatuanOption;
use App\Models\StockHistory;
use Carbon\Carbon;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Inertia\Inertia;
use Maatwebsite\Excel\Facades\Excel;

class ProductController extends Controller
{
    public function index(Request $request)
    {
        $query = Product::with(['category', 'satuan', 'units'])->where('active', true);

        if ($request->filled('search')) {
            $query->where('name', 'like', '%' . $request->search . '%');
        }
        if ($request->filled('category_id')) {
            $query->where('category_id', $request->category_id);
        }

        $products   = $query->latest()->paginate(15)->withQueryString();
        $categories = Category::orderBy('name')->get();
        $satuans    = SatuanOption::orderBy('name')->get();

        return Inertia::render('Products/Index', [
            'products'   => $products,
            'categories' => $categories,
            'satuans'    => $satuans,
            'filters'    => $request->only(['search', 'category_id']),
        ]);
    }

    public function store(Request $request)
    {
        $validated = $request->validate([
            'name'        => 'required|string|max:255',
            'barcode'     => 'nullable|string|max:100|unique:products,barcode',
            'category_id' => 'nullable|exists:categories,id',
            'satuan_id'   => 'required|exists:satuan_options,id',
            'description' => 'nullable|string',
            'cost_price'  => 'required|numeric|min:0',
            'sell_price'  => 'required|numeric|min:0',
            'photo'       => 'nullable|image|max:2048',
            'units'       => 'nullable|array',
            'units.*.unit_name' => 'required|string',
            'units.*.conversion_value' => 'required|numeric|min:0',
            'units.*.sell_price' => 'required|numeric|min:0',
            'units.*.is_base' => 'nullable|boolean',
        ]);

        $photoPath = null;
        if ($request->hasFile('photo')) {
            $photoPath = $request->file('photo')->store('products', 'public');
        }

        $product = Product::create([
            ...$validated,
            'stock'  => 0, // stok awal 0, ditambah via pembelian
            'photo'  => $photoPath,
            'active' => true,
        ]);

        if ($request->has('units')) {
            foreach ($request->units as $unitData) {
                $product->units()->create([
                    'unit_name' => $unitData['unit_name'],
                    'conversion_value' => $unitData['conversion_value'],
                    'sell_price' => $unitData['sell_price'],
                    'is_base' => $unitData['is_base'] ?? false,
                ]);
            }
        }

        return back()->with('success', 'Produk berhasil ditambahkan.');
    }

    public function update(Request $request, Product $product)
    {
        $validated = $request->validate([
            'name'        => 'required|string|max:255',
            'barcode'     => 'nullable|string|max:100|unique:products,barcode,' . $product->id,
            'category_id' => 'nullable|exists:categories,id',
            'satuan_id'   => 'required|exists:satuan_options,id',
            'description' => 'nullable|string',
            'cost_price'  => 'required|numeric|min:0',
            'sell_price'  => 'required|numeric|min:0',
            'photo'       => 'nullable|image|max:2048',
            'units'       => 'nullable|array',
            'units.*.unit_name' => 'required|string',
            'units.*.conversion_value' => 'required|numeric|min:0',
            'units.*.sell_price' => 'required|numeric|min:0',
            'units.*.is_base' => 'nullable|boolean',
        ]);

        if ($request->hasFile('photo')) {
            if ($product->photo) {
                Storage::disk('public')->delete($product->photo);
            }
            $validated['photo'] = $request->file('photo')->store('products', 'public');
        }

        $product->update($validated);

        if ($request->has('units')) {
            $existingUnitIds = [];
            foreach ($request->units as $unitData) {
                $unit = $product->units()->updateOrCreate(
                    ['unit_name' => $unitData['unit_name']],
                    [
                        'conversion_value' => $unitData['conversion_value'],
                        'sell_price' => $unitData['sell_price'],
                        'is_base' => $unitData['is_base'] ?? false,
                    ]
                );
                $existingUnitIds[] = $unit->id;
            }
            // Optional: You can choose to soft-delete units not in $existingUnitIds if you want.
            // Leaving them there for historical reference in existing receipts.
        }

        return back()->with('success', 'Produk berhasil diperbarui.');
    }

    public function destroy(Product $product)
    {
        $product->update(['active' => false]);
        return back()->with('success', 'Produk berhasil dinonaktifkan.');
    }

    public function import(Request $request)
    {
        $request->validate([
            'file' => 'required|file|mimes:xlsx,xls,csv',
        ]);

        try {
            $file = $request->file('file');
            $data = \PhpOffice\PhpSpreadsheet\IOFactory::load($file->getRealPath());
            $sheet = $data->getActiveSheet()->toArray(null, true, true, true);

            $imported = 0;
            foreach ($sheet as $index => $row) {
                if ($index === 1) continue; // skip header

                $name = trim($row['A'] ?? '');
                if (empty($name)) continue;

                // Find or create category
                $category = null;
                if (!empty($row['C'])) {
                    $category = Category::firstOrCreate(['name' => trim($row['C'])]);
                }

                // Find or create satuan
                $satuan = null;
                if (!empty($row['D'])) {
                    $satuan = SatuanOption::firstOrCreate(['name' => trim($row['D'])]);
                }

                Product::create([
                    'name'        => $name,
                    'barcode'     => trim($row['B'] ?? '') ?: null,
                    'category_id' => $category?->id,
                    'satuan_id'   => $satuan?->id,
                    'description' => trim($row['E'] ?? '') ?: null,
                    'cost_price'  => (float)($row['F'] ?? 0),
                    'sell_price'  => (float)($row['G'] ?? 0),
                    'stock'       => 0,
                    'active'      => true,
                ]);
                $imported++;
            }

            return back()->with('success', "Berhasil mengimpor {$imported} produk.");
        } catch (\Exception $e) {
            return back()->withErrors(['file' => 'Gagal mengimpor: ' . $e->getMessage()]);
        }
    }
}
