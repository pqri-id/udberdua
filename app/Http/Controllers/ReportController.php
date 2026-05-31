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

class ReportController extends Controller
{
    public function index(Request $request)
    {
        // Default: Awal bulan ini sampai hari ini
        $startDate  = $request->input('start_date', Carbon::now()->startOfMonth()->toDateString());
        $endDate    = $request->input('end_date', Carbon::today()->toDateString());
        $typeFilter = $request->input('type', 'all');

        $start = Carbon::parse($startDate)->startOfDay();
        $end   = Carbon::parse($endDate)->endOfDay();

        // --- 1. Ringkasan Angka (Summary Cards) ---
        // Pemasukan murni dari Penjualan
        $totalSalesIncome = Sale::whereBetween('date', [$start, $end])->sum('total');
        
        // Pemasukan tambahan dari tabel transaksi (jika ada selain penjualan)
        $extraIncome = Transaction::where('type', 'income')
            ->where('category', '!=', 'Penjualan') // Agar tidak double count jika penjualan dicatat di dua tempat
            ->whereBetween('date', [$start, $end])
            ->sum('amount');

        $totalIncome = $totalSalesIncome + $extraIncome;

        // Exclude kembalian legacy data from expense
        $totalExpense = Transaction::where('type', 'expense')
            ->where('category', '!=', 'Kembalian')
            ->whereBetween('date', [$start, $end])
            ->sum('amount');

        $totalPurchase = Transaction::where('type', 'expense')
            ->where('category', 'Pembelian Barang')
            ->whereBetween('date', [$start, $end])
            ->sum('amount');

        $operationalExpense = $totalExpense - $totalPurchase;

        $totalChange = Transaction::where('type', 'expense')
            ->where('category', 'Kembalian')
            ->whereBetween('date', [$start, $end])
            ->sum('amount');

        // HPP (Cost of Goods Sold)
        $cogs = SaleItem::whereHas('sale', fn($q) => $q->whereBetween('date', [$start, $end]))
            ->sum('total_cost');

        $grossProfit = $totalSalesIncome - $cogs;
        $netProfit   = $grossProfit + $extraIncome - $operationalExpense;
        $netCashflow = $totalIncome - $totalExpense;

        // --- 2. Logika Grafik Harian (Rekam Per Tanggal 1, 2, 3...) ---
        // Ambil Data Penjualan Per Hari
        $dailySales = Sale::selectRaw('DATE(date) as date_only, SUM(total) as total')
            ->whereBetween('date', [$start, $end])
            ->groupBy('date_only')
            ->pluck('total', 'date_only');

        // Ambil Data Pengeluaran Per Hari
        $dailyExpenses = Transaction::where('type', 'expense')
            ->selectRaw('DATE(date) as date_only, SUM(amount) as total')
            ->whereBetween('date', [$start, $end])
            ->groupBy('date_only')
            ->pluck('total', 'date_only');

        $chartLabels = [];
        $incomeData  = [];
        $expenseData = [];
        $profitData  = [];

        $period = CarbonPeriod::create($start, $end);

        foreach ($period as $date) {
            $dateString = $date->toDateString();
            
            // Sumbu X: Angka tanggal (1, 2, 3...)
            $chartLabels[] = (int) $date->format('d'); 
            
            // Ambil nominal atau 0 jika kosong
            $inc = (float) ($dailySales[$dateString] ?? 0);
            $exp = (float) ($dailyExpenses[$dateString] ?? 0);
            
            $incomeData[]  = $inc;
            $expenseData[] = $exp;
            $profitData[]  = $inc - $exp; // Laba harian
        }

        // --- 3. Tabel Data ---
        $txQuery = Transaction::whereBetween('date', [$start, $end])->latest('date');
        if ($typeFilter !== 'all') {
            $txQuery->where('type', $typeFilter);
        }
        $transactions = $txQuery->paginate(20)->withQueryString();

        $sales = Sale::with(['user'])
            ->whereBetween('date', [$start, $end])
            ->latest()
            ->paginate(15)
            ->withQueryString();

        return Inertia::render('Reports/Index', [
            'summary' => [
                'total_income'   => (float) $totalIncome,
                'total_expense'  => (float) $totalExpense,
                'total_purchase' => (float) $totalPurchase,
                'operational_expense' => (float) $operationalExpense,
                'total_change'   => (float) $totalChange,
                'gross_profit'   => (float) $grossProfit,
                'net_profit'     => (float) $netProfit,
                'net_cashflow'   => (float) $netCashflow,
            ],
            'chart' => [
                'labels'  => $chartLabels,
                'income'  => $incomeData,  // Nilai Rupiah
                'expense' => $expenseData, // Nilai Rupiah
                'profit'  => $profitData,  // Nilai Rupiah
            ],
            'transactions' => $transactions,
            'sales'        => $sales,
            'filters'      => [
                'start_date' => $startDate,
                'end_date'   => $endDate,
                'type'       => $typeFilter,
            ],
        ]);
    }

    public function printCashflow(Request $request)
    {
        $startDate = $request->input('start_date', Carbon::now()->startOfMonth()->toDateString());
        $endDate   = $request->input('end_date', Carbon::today()->toDateString());
        $typeFilter = $request->input('type', 'all');

        $start = Carbon::parse($startDate)->startOfDay();
        $end   = Carbon::parse($endDate)->endOfDay();
        
        $totalSalesIncome = Sale::whereBetween('date', [$start, $end])->sum('total');
        $extraIncome = Transaction::where('type', 'income')->where('category', '!=', 'Penjualan')->whereBetween('date', [$start, $end])->sum('amount');
        $totalIncome = $totalSalesIncome + $extraIncome;

        $totalExpense = Transaction::where('type', 'expense')->where('category', '!=', 'Kembalian')->whereBetween('date', [$start, $end])->sum('amount');
        $totalPurchase = Transaction::where('type', 'expense')->where('category', 'Pembelian Barang')->whereBetween('date', [$start, $end])->sum('amount');
        $operationalExpense = $totalExpense - $totalPurchase;
        $totalChange = Transaction::where('type', 'expense')->where('category', 'Kembalian')->whereBetween('date', [$start, $end])->sum('amount');
        $cogs = SaleItem::whereHas('sale', fn($q) => $q->whereBetween('date', [$start, $end]))->sum('total_cost');

        $grossProfit = $totalSalesIncome - $cogs;
        $netProfit   = $grossProfit + $extraIncome - $operationalExpense;
        $netCashflow = $totalIncome - $totalExpense;

        $summary = [
            'total_income'   => $totalIncome,
            'total_expense'  => $totalExpense,
            'total_purchase' => $totalPurchase,
            'operational_expense' => $operationalExpense,
            'total_change'   => $totalChange,
            'cogs'           => $cogs,
            'gross_profit'   => $grossProfit,
            'net_profit'     => $netProfit,
            'net_cashflow'   => $netCashflow,
        ];

        $txQuery = Transaction::whereBetween('date', [$start, $end])->orderBy('date');
        if ($typeFilter !== 'all') {
            $txQuery->where('type', $typeFilter);
        }
        $transactions = $txQuery->get();

        $typeLabelMap = ['all' => 'Semua', 'income' => 'Pemasukan', 'expense' => 'Pengeluaran'];
        $typeLabel    = $typeLabelMap[$typeFilter] ?? 'Semua';

        return view('reports.cashflow-print', compact('startDate', 'endDate', 'transactions', 'summary', 'typeLabel'));
    }
}