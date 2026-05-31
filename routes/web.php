<?php

use App\Http\Controllers\CashierController;
use App\Http\Controllers\CategoryController;
use App\Http\Controllers\DashboardController;
use App\Http\Controllers\HistoryController;
use App\Http\Controllers\ProfileController;
use App\Http\Controllers\ProductController;
use App\Http\Controllers\PurchaseController;
use App\Http\Controllers\ReportController;
use App\Http\Controllers\SatuanOptionController;
use App\Http\Controllers\UserManagementController;
use Illuminate\Support\Facades\Route;

// Root redirect
Route::get('/', function () {
    return redirect()->route('login');
});

Route::middleware('auth')->group(function () {

    // ── Profile ────────────────────────────────────────────────
    Route::get('/profile',    [ProfileController::class, 'edit'])->name('profile.edit');
    Route::patch('/profile',  [ProfileController::class, 'update'])->name('profile.update');
    Route::delete('/profile', [ProfileController::class, 'destroy'])->name('profile.destroy');

    // ── Admin + Kasir ──────────────────────────────────────────
    Route::middleware('role:Admin,Kasir')->group(function () {
        Route::get('/dashboard', [DashboardController::class, 'index'])->name('dashboard');
        Route::get('/kasir',     [CashierController::class, 'index'])->name('kasir.index');
        Route::post('/kasir/checkout',    [CashierController::class, 'checkout'])->name('kasir.checkout');
        Route::post('/kasir/daily-cash',  [CashierController::class, 'saveDailyCash'])->name('kasir.save-daily-cash');
        Route::get('/kasir/print/{sale}', [CashierController::class, 'printReceipt'])->name('kasir.print');
        
        // Products (View Only for Kasir)
        Route::get('/products',  [ProductController::class, 'index'])->name('products.index');
    });

    // ── Admin only ─────────────────────────────────────────────
    Route::middleware('role:Admin')->group(function () {

        // Products (Create, Update, Delete, Import)
        Route::post('/products/import',          [ProductController::class, 'import'])->name('products.import');
        Route::post('/products',                 [ProductController::class, 'store'])->name('products.store');
        Route::put('/products/{product}',        [ProductController::class, 'update'])->name('products.update');
        Route::delete('/products/{product}',     [ProductController::class, 'destroy'])->name('products.destroy');

        // Purchases
        Route::get('/purchases',                 [PurchaseController::class, 'index'])->name('purchases.index');
        Route::post('/purchases',                [PurchaseController::class, 'store'])->name('purchases.store');
        Route::post('/purchases/expenses',       [PurchaseController::class, 'storeExpense'])->name('purchases.expense.store');
        Route::post('/purchases/expenses',       [PurchaseController::class, 'storeExpense'])->name('purchases.expense.store');
        Route::get('/purchases/{purchase}',      [PurchaseController::class, 'show'])->name('purchases.show');

        // Stok / Inventory History
        Route::get('/history',                   [HistoryController::class, 'index'])->name('history.index');
        Route::get('/history/print',             [HistoryController::class, 'print'])->name('history.print');
        Route::post('/history/adjust',           [HistoryController::class, 'adjust'])->name('history.adjust');

        // Reports / Cashflow
        Route::get('/reports',                          [ReportController::class, 'index'])->name('reports.index');
        Route::get('/reports/print/cashflow',           [ReportController::class, 'printCashflow'])->name('reports.print.cashflow');

        // User Management
        Route::get('/users',                     [UserManagementController::class, 'index'])->name('users.index');
        Route::post('/users',                    [UserManagementController::class, 'store'])->name('users.store');
        Route::put('/users/{user}',              [UserManagementController::class, 'update'])->name('users.update');
        Route::delete('/users/{user}',           [UserManagementController::class, 'destroy'])->name('users.destroy');

        // Category and Satuan Options
        Route::get('/categories',                [CategoryController::class, 'index'])->name('categories.index');
        Route::post('/categories',               [CategoryController::class, 'store'])->name('categories.store');
        Route::get('/satuan-options',            [SatuanOptionController::class, 'index'])->name('satuan-options.index');
        Route::post('/satuan-options',           [SatuanOptionController::class, 'store'])->name('satuan-options.store');
    });
});

require __DIR__ . '/auth.php';
