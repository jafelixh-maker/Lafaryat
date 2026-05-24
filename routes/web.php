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

    Route::get('/', [DashboardController::class, 'index'])
        ->middleware(['auth', 'verified'])
        ->name('dashboard');

    Route::resource('categories', CategoryController::class)
        ->only(['index', 'store', 'update', 'destroy']);

    Route::resource('laboratories', LaboratoryController::class)
        ->only(['index', 'store', 'update', 'destroy']);

    Route::get('products/search', [ProductController::class, 'search'])
        ->name('products.search');

    Route::resource('products', ProductController::class)
        ->only(['index', 'store', 'update', 'destroy']);

    Route::resource('batches', BatchController::class)
        ->only(['index', 'store', 'update']);

    Route::patch('batches/{batch}/recall', [BatchController::class, 'recall'])
        ->name('batches.recall');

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

    Route::get('stock-movements', [StockMovementController::class, 'index'])
        ->name('stock-movements.index');

    Route::get('stock-movements/product/{product}', [StockMovementController::class, 'byProduct'])
        ->name('stock-movements.by-product');

    Route::get('stock-movements/batch/{batch}', [StockMovementController::class, 'byBatch'])
        ->name('stock-movements.by-batch');

    Route::resource('users', UserController::class)
        ->only(['index', 'store', 'update', 'destroy']);

    Route::patch('users/{user}/reset-password', [UserController::class, 'resetPassword'])
        ->name('users.reset-password');

    Route::prefix('reports')->middleware(['auth', 'verified'])->group(function () {
        // Vista principal
        Route::get('/', [ReportController::class, 'index'])->name('reports.index');

        // Stock
        Route::get('stock/pdf',   [ReportController::class, 'stockPdf'])->name('reports.stock.pdf');
        Route::get('stock/excel', [ReportController::class, 'stockExcel'])->name('reports.stock.excel');

        // Kardex
        Route::get('kardex/pdf',   [ReportController::class, 'kardexPdf'])->name('reports.kardex.pdf');
        Route::get('kardex/excel', [ReportController::class, 'kardexExcel'])->name('reports.kardex.excel');

        // Lotes por vencer
        Route::get('expiring/pdf',   [ReportController::class, 'expiringPdf'])->name('reports.expiring.pdf');
        Route::get('expiring/excel', [ReportController::class, 'expiringExcel'])->name('reports.expiring.excel');
    });
});
require __DIR__ . '/settings.php';
