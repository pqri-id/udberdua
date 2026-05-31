<?php

namespace App\Http\Controllers;

use App\Models\Product;
use App\Models\Sale;
use App\Models\SaleItem;
use App\Models\Transaction;
use Carbon\Carbon;
use Carbon\CarbonPeriod;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Illuminate\Support\Facades\DB;

class DashboardController extends Controller
{
    public function index(Request $request)
    {
        $startDate = $request->input('start_date', Carbon::today()->toDateString());
        $endDate   = $request->input('end_date', Carbon::today()->toDateString());

        $start = Carbon::parse($startDate)->startOfDay();
        $end   = Carbon::parse($endDate)->endOfDay();

        // 1. Summary Cards Logic
        $totalSales = Sale::whereBetween('date', [$start, $end])->sum('total');
        $totalExpenses = Transaction::where('type', 'expense')
            ->where('category', '!=', 'Kembalian')
            ->whereBetween('date', [$start, $end])
            ->sum('amount');
            
        $extraIncome = Transaction::where('type', 'income')
            ->whereBetween('date', [$start, $end])
            ->where('category', '!=', 'Penjualan')
            ->sum('amount');
            
        $totalIncome = $totalSales + $extraIncome;
        $totalPurchase = Transaction::where('type', 'expense')
            ->where('category', 'Pembelian Barang')
            ->whereBetween('date', [$start, $end])
            ->sum('amount');
            
        $operationalExpenses = $totalExpenses - $totalPurchase;
        $cogs = SaleItem::whereHas('sale', fn($q) => $q->whereBetween('date', [$start, $end]))->sum('total_cost');

        $grossProfit = $totalSales - $cogs;
        $netProfit   = $grossProfit + $extraIncome - $operationalExpenses;

        // 2. Smart Chart Logic (Hourly, Daily, Monthly)
        $diffDays = $start->diffInDays($end);
        $isHourly = ($startDate === $endDate);
        $isMonthly = $diffDays > 31;

        $chartLabels = [];
        $chartData   = [];

        if ($isMonthly) {
            $rawData = Sale::selectRaw('DATE_FORMAT(date, "%Y-%m") as period, SUM(total) as total')
                ->whereBetween('date', [$start, $end])
                ->groupBy('period')->orderBy('period')->get()->pluck('total', 'period');

            $period = CarbonPeriod::create($start->startOfMonth(), '1 month', $end->startOfMonth());
            foreach ($period as $dt) {
                $chartLabels[] = $dt->format('M Y');
                $chartData[] = (float) ($rawData[$dt->format('Y-m')] ?? 0);
            }
        } elseif ($isHourly) {
            // --- FIX TIMEZONE DI SINI ---
            // Mengonversi waktu database (UTC +00:00) ke WIB (+07:00) sebelum mengambil JAM-nya
            $rawData = Sale::selectRaw("HOUR(CONVERT_TZ(date, '+00:00', '+07:00')) as hour, SUM(total) as total")
                ->whereDate('date', $startDate)
                ->groupBy('hour')
                ->get()
                ->pluck('total', 'hour');

            for ($h = 0; $h < 24; $h++) {
                $chartLabels[] = str_pad($h, 2, '0', STR_PAD_LEFT) . ':00';
                $chartData[] = (float) ($rawData[$h] ?? 0);
            }
        } else {
            $rawData = Sale::selectRaw('DATE(date) as date_only, SUM(total) as total')
                ->whereBetween('date', [$start, $end])
                ->groupBy('date_only')->get()->pluck('total', 'date_only');

            $period = CarbonPeriod::create($start, $end);
            foreach ($period as $date) {
                $chartLabels[] = (int) $date->format('d'); 
                $chartData[] = (float) ($rawData[$date->toDateString()] ?? 0);
            }
        }

        return Inertia::render('Dashboard', [
            'stats' => [
                'total_sales' => (float) $totalSales,
                'total_expenses' => (float) $totalExpenses,
                'total_income' => (float) $totalIncome,
                'net_profit' => (float) $netProfit,
                'total_products' => Product::where('active', true)->count(),
                'total_stock_value' => (float) Product::where('active', true)->selectRaw('SUM(cost_price * stock) as total')->value('total'),
            ],
            'chart' => [
                'labels' => $chartLabels,
                'data' => $chartData,
                'is_monthly' => $isMonthly,
                'is_hourly' => $isHourly,
            ],
            'low_stock_products' => Product::where('active', true)->where('stock', '<=', 5)->orderBy('stock', 'asc')->limit(10)->get(['id', 'name', 'stock', 'sell_price']),
            'top_profitable' => SaleItem::selectRaw('product_id, SUM(qty) as total_qty, SUM(subtotal) as total_revenue')
                ->with('product:id,name,cost_price')
                ->whereHas('sale', fn($q) => $q->whereBetween('date', [$start, $end]))
                ->groupBy('product_id')->get()->map(fn($item) => [
                    'name' => $item->product->name ?? 'N/A',
                    'profit' => $item->total_revenue - (($item->product->cost_price ?? 0) * $item->total_qty),
                    'total_qty' => (int) $item->total_qty,
                ])->sortByDesc('profit')->values()->take(5),
            'recent_sales' => Sale::with('user')->latest()->limit(10)->get()->map(fn($s) => [
                'id' => $s->id, 
                'invoice_no' => $s->invoice_no, 
                // Gunakan timezone WIB untuk tampilan tabel agar konsisten
                'date' => $s->created_at->timezone('Asia/Jakarta')->format('Y-m-d H:i') . ' WIB',
                'total' => (float) $s->total, 
                'cashier' => $s->user->name ?? 'Sistem',
                'items_count' => DB::table('sale_items')->where('sale_id', $s->id)->count(),
            ]),
            'filters' => ['start_date' => $startDate, 'end_date' => $endDate],
        ]);
    }
}