<?php

namespace App\Imports;

use App\Models\Category;
use App\Models\Purchase;
use App\Models\Product;
use App\Models\PurchaseItem;
use App\Models\SatuanOption;
use Illuminate\Support\Facades\Auth;
use Maatwebsite\Excel\Concerns\ToModel;
use Maatwebsite\Excel\Concerns\WithHeadingRow;

class ProductsImport implements ToModel, WithHeadingRow
{
    protected ?Purchase $purchase = null;

    protected function getOrCreatePurchase(): Purchase
    {
        if ($this->purchase instanceof Purchase) {
            return $this->purchase;
        }

        $today = now();
        $prefix = 'IMP-' . $today->format('Ymd') . '-';
        $last = Purchase::where('reference_number', 'like', $prefix . '%')
            ->orderBy('id', 'desc')
            ->first();
        $seq = $last ? ((int) substr($last->reference_number, -4)) + 1 : 1;

        $reference = $prefix . str_pad((string) $seq, 4, '0', STR_PAD_LEFT);

        $this->purchase = Purchase::create([
            'reference_number' => $reference,
            'purchase_date' => $today->toDateString(),
            'total' => 0,
            'note' => 'Import produk dari Excel',
            'user_id' => Auth::id(),
        ]);

        return $this->purchase;
    }

    /**
     * Baris Excel: nama (atau name), kategori (atau category), deskripsi (atau description),
     * harga (atau price), stok (atau stock), satuan (atau unit).
     */
    public function model(array $row): ?Product
    {
        $name = trim((string) ($row['nama'] ?? $row['name'] ?? ''));
        $kategori = trim((string) ($row['kategori'] ?? $row['category'] ?? ''));
        if ($name === '' || $kategori === '') {
            return null;
        }

        $category = Category::where('name', $kategori)->orWhere('code', $kategori)->first();
        if (! $category) {
            return null;
        }

        $satuanName = trim((string) ($row['satuan'] ?? $row['unit'] ?? ''));
        $satuan = $satuanName !== ''
            ? SatuanOption::where('name', $satuanName)->first()?->name
            : null;

        $description = trim((string) ($row['deskripsi'] ?? $row['description'] ?? ''));
        $price = (float) ($row['harga'] ?? $row['price'] ?? 0);
        $stock = (int) ($row['stok'] ?? $row['stock'] ?? 0);
        $costPrice = (float) ($row['cost_price'] ?? $row['modal'] ?? 0);

        $seq = Product::where('category_id', $category->id)->count() + 1;
        $idproduct = 'BRG-' . strtoupper($category->code) . str_pad((string) $seq, 2, '0', STR_PAD_LEFT) . now()->format('dmY');

        $product = Product::create([
            'idproduct' => $idproduct,
            'category_id' => $category->id,
            'categories' => $category->name,
            'name' => $name,
            'description' => $description ?: null,
            'price' => max(0, $price),
            'cost_price' => max(0, $costPrice),
            'stock' => max(0, $stock),
            'satuan' => $satuan,
        ]);

        if ($stock > 0 && $costPrice > 0) {
            $purchase = $this->getOrCreatePurchase();
            $subtotal = $costPrice * $stock;

            $purchase->items()->create([
                'product_id' => $product->id,
                'price' => $costPrice,
                'qty' => $stock,
                'subtotal' => $subtotal,
            ]);

            $purchase->increment('total', $subtotal);
        }

        return null;
    }
}
