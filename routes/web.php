<?php

use App\Http\Controllers\DashboardController;
use App\Http\Controllers\BatchController;
use App\Http\Controllers\CategoryController;
use App\Http\Controllers\DepartureController;
use App\Http\Controllers\EntryController;
use App\Http\Controllers\LaboratoryController;
use App\Http\Controllers\ProductController;
use App\Http\Controllers\StockMovementController;
use App\Http\Controllers\UserController;
use App\Http\Controllers\ReportController;
use Illuminate\Support\Facades\Route;
use Inertia\Inertia;

Route::middleware(['auth', 'verified'])->group(function () {

    // Dashboard — cualquier autenticado
    Route::get('/', [DashboardController::class, 'index'])->name('dashboard');

    // ── Catálogos (admin y super_admin) ───────────────────────────
    Route::middleware('permission:categories.view')->group(function () {
        Route::resource('categories', CategoryController::class)
            ->only(['index', 'store', 'update', 'destroy']);
    });

    Route::middleware('permission:laboratories.view')->group(function () {
        Route::resource('laboratories', LaboratoryController::class)
            ->only(['index', 'store', 'update', 'destroy']);
    });

    // ── Productos (admin y super_admin) ───────────────────────────
    Route::middleware('permission:products.view')->group(function () {
        Route::get('products/search', [ProductController::class, 'search'])
            ->name('products.search');

        Route::resource('products', ProductController::class)
            ->only(['index', 'store', 'update', 'destroy']);
    });

    // ── Lotes (todos los roles) ───────────────────────────────────
    Route::middleware('permission:batches.view')->group(function () {
        Route::resource('batches', BatchController::class)
            ->only(['index', 'store', 'update']);

        Route::patch('batches/{batch}/recall', [BatchController::class, 'recall'])
            ->name('batches.recall');
    });

    // ── Ingresos (todos los roles) ────────────────────────────────
    Route::middleware('permission:entries.view')->group(function () {
        Route::get('entries/create', function () {
            return Inertia::render('Entries/create', [
                'laboratories' => \App\Models\Laboratory::active()
                    ->select('id', 'name')
                    ->orderBy('name')
                    ->get(),
                'categories' => \App\Models\Category::active()
                    ->select('id', 'name')
                    ->orderBy('name')
                    ->get(),
            ]);
        })->name('entries.create');

        Route::resource('entries', EntryController::class)
            ->only(['index', 'show', 'store']);

        Route::patch('entries/{entry}/confirm', [EntryController::class, 'confirm'])
            ->name('entries.confirm');

        Route::patch('entries/{entry}/cancel', [EntryController::class, 'cancel'])
            ->name('entries.cancel');
    });

    // ── Salidas (todos los roles) ─────────────────────────────────
    Route::middleware('permission:departures.view')->group(function () {
        Route::get('departures/create', function () {
            return Inertia::render('Departures/create', [
                'categories' => \App\Models\Category::active()
                    ->select('id', 'name')
                    ->orderBy('name')
                    ->get(),
            ]);
        })->name('departures.create');

        Route::resource('departures', DepartureController::class)
            ->only(['index', 'show', 'store']);

        Route::patch('departures/{departure}/confirm', [DepartureController::class, 'confirm'])
            ->name('departures.confirm');

        Route::patch('departures/{departure}/cancel', [DepartureController::class, 'cancel'])
            ->name('departures.cancel');
    });

    // ── Movimientos de stock (todos los roles) ────────────────────
    Route::middleware('permission:stock_movements.view')->group(function () {
        Route::get('stock-movements', [StockMovementController::class, 'index'])
            ->name('stock-movements.index');

        Route::get('stock-movements/product/{product}', [StockMovementController::class, 'byProduct'])
            ->name('stock-movements.by-product');

        Route::get('stock-movements/batch/{batch}', [StockMovementController::class, 'byBatch'])
            ->name('stock-movements.by-batch');
    });

    // ── Usuarios (admin y super_admin) ────────────────────────────
    Route::middleware('permission:users.view')->group(function () {
        Route::resource('users', UserController::class)
            ->only(['index', 'store', 'update', 'destroy']);

        Route::patch('users/{user}/reset-password', [UserController::class, 'resetPassword'])
            ->name('users.reset-password');
    });

    // ── Reportes (admin y super_admin) ────────────────────────────
    Route::middleware('permission:reports.view')->prefix('reports')->group(function () {
        Route::get('/', [ReportController::class, 'index'])->name('reports.index');

        Route::get('stock/pdf',            [ReportController::class, 'stockPdf']);
        Route::get('stock/excel',          [ReportController::class, 'stockExcel']);

        // Kardex
        Route::get('kardex/pdf',           [ReportController::class, 'kardexPdf']);
        Route::get('kardex/excel',         [ReportController::class, 'kardexExcel']);

        // Lotes por vencer
        Route::get('expiring/pdf',         [ReportController::class, 'expiringPdf']);
        Route::get('expiring/excel',       [ReportController::class, 'expiringExcel']);

        // Ventas por período  ← NUEVO
        Route::get('sales/pdf',            [ReportController::class, 'salesPdf']);
        Route::get('sales/excel',          [ReportController::class, 'salesExcel']);

        // Sin movimiento  ← NUEVO
        Route::get('no-movement/pdf',      [ReportController::class, 'noMovementPdf']);
        Route::get('no-movement/excel',    [ReportController::class, 'noMovementExcel']);

        // Por laboratorio  ← NUEVO
        Route::get('laboratory/pdf',       [ReportController::class, 'laboratoryPdf']);
        Route::get('laboratory/excel',     [ReportController::class, 'laboratoryExcel']);
    });
});

require __DIR__ . '/settings.php';
