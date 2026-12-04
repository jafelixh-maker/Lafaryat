<?php

use App\Http\Controllers\DashboardController;
use App\Http\Controllers\BatchController;
use App\Http\Controllers\CategoryController;
use App\Http\Controllers\ClientController;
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

    // Búsqueda rápida (Ctrl + K); el permiso se valida en el controlador
    Route::get('quick-search', \App\Http\Controllers\QuickSearchController::class)->name('quick-search');

    // ── Catálogos (admin y super_admin) ───────────────────────────
    Route::middleware('permission:categories.view')->group(function () {
        Route::resource('categories', CategoryController::class)
            ->only(['index', 'store', 'update', 'destroy']);
    });

    Route::middleware('permission:laboratories.view')->group(function () {
        Route::resource('laboratories', LaboratoryController::class)
            ->only(['index', 'store', 'update', 'destroy']);
    });

    Route::middleware('permission:clients.view')->group(function () {
        Route::resource('clients', ClientController::class)
            ->only(['index', 'store', 'update', 'destroy']);
    });

    // ── Productos (admin y super_admin) ───────────────────────────
    Route::middleware('permission:products.view')->group(function () {
        Route::get('products/search', [ProductController::class, 'search'])
            ->name('products.search');

        Route::resource('products', ProductController::class)
            ->only(['index', 'store', 'update', 'destroy']);
    });

    // ── Pedidos de representantes de ventas ───────────────────────
    Route::middleware('permission:orders.view')->group(function () {
        Route::get('orders', [\App\Http\Controllers\OrderController::class, 'index'])->name('orders.index');
        Route::post('orders', [\App\Http\Controllers\OrderController::class, 'store'])->name('orders.store');
        Route::patch('orders/{order}/cancel', [\App\Http\Controllers\OrderController::class, 'cancel'])->name('orders.cancel');
    });

    // ── Atención de pedidos (almacén, pestaña "Atender pedidos" de Salidas) ──
    Route::middleware('permission:order_processing.view')->group(function () {
        Route::redirect('products/orders', '/departures/orders');
        Route::get('departures/orders', [\App\Http\Controllers\OrderProcessingController::class, 'index'])->name('orders.processing');
        Route::patch('orders/{order}/take', [\App\Http\Controllers\OrderProcessingController::class, 'take'])->name('orders.take');
        Route::patch('orders/{order}/release', [\App\Http\Controllers\OrderProcessingController::class, 'release'])->name('orders.release');
        Route::patch('orders/{order}/confirm', [\App\Http\Controllers\OrderProcessingController::class, 'confirm'])->name('orders.confirm');
        Route::patch('orders/{order}/reject', [\App\Http\Controllers\OrderProcessingController::class, 'reject'])->name('orders.reject');
    });

    // ── Toma de inventario desde Excel ──────────────────────────
    Route::middleware('permission:inventory.import')->group(function () {
        Route::get('inventory/import', [\App\Http\Controllers\InventoryImportController::class, 'index'])->name('inventory.import');
        Route::post('inventory/import', [\App\Http\Controllers\InventoryImportController::class, 'store'])->name('inventory.import.store');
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
                // Las salidas se hacen solo a clientes registrados (hospitales, clínicas, boticas, farmacias)
                'clients' => \App\Models\Client::query()
                    ->where('is_active', true)
                    ->select('id', 'name', 'document', 'province')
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
        // Los usuarios no se eliminan: se desactivan o se les pone fecha de vencimiento
        Route::resource('users', UserController::class)
            ->only(['index', 'store', 'update']);

        Route::patch('users/{user}/password', [UserController::class, 'setPassword'])
            ->name('users.set-password');
    });

    // ── Perfiles: módulos visibles y reglas de sesión (solo super admin) ──
    Route::middleware('role:super_admin')->group(function () {
        Route::resource('roles', \App\Http\Controllers\RoleController::class)
            ->only(['index', 'store', 'update', 'destroy']);
    });

    // ── Reportes (admin y super_admin) ────────────────────────────
    Route::middleware('permission:reports.view')->prefix('reports')->group(function () {
        Route::get('/', [ReportController::class, 'index'])->name('reports.index');

        // Preview (JSON para vista previa en pantalla)
        Route::get('preview/stock',       [ReportController::class, 'previewStock'])->name('reports.preview.stock');
        Route::get('preview/kardex',      [ReportController::class, 'previewKardex'])->name('reports.preview.kardex');
        Route::get('preview/expiring',    [ReportController::class, 'previewExpiring'])->name('reports.preview.expiring');
        Route::get('preview/sales',       [ReportController::class, 'previewSales'])->name('reports.preview.sales');
        Route::get('preview/no-movement', [ReportController::class, 'previewNoMovement'])->name('reports.preview.no-movement');
        Route::get('preview/laboratory',  [ReportController::class, 'previewLaboratory'])->name('reports.preview.laboratory');

        // Exportar PDF
        Route::get('stock/pdf',       [ReportController::class, 'stockPdf'])->name('reports.stock.pdf');
        Route::get('kardex/pdf',      [ReportController::class, 'kardexPdf'])->name('reports.kardex.pdf');
        Route::get('expiring/pdf',    [ReportController::class, 'expiringPdf'])->name('reports.expiring.pdf');
        Route::get('sales/pdf',       [ReportController::class, 'salesPdf'])->name('reports.sales.pdf');
        Route::get('no-movement/pdf', [ReportController::class, 'noMovementPdf'])->name('reports.no-movement.pdf');
        Route::get('laboratory/pdf',  [ReportController::class, 'laboratoryPdf'])->name('reports.laboratory.pdf');

        // Exportar Excel
        Route::get('stock/excel',       [ReportController::class, 'stockExcel'])->name('reports.stock.excel');
        Route::get('kardex/excel',      [ReportController::class, 'kardexExcel'])->name('reports.kardex.excel');
        Route::get('expiring/excel',    [ReportController::class, 'expiringExcel'])->name('reports.expiring.excel');
        Route::get('sales/excel',       [ReportController::class, 'salesExcel'])->name('reports.sales.excel');
        Route::get('no-movement/excel', [ReportController::class, 'noMovementExcel'])->name('reports.no-movement.excel');
        Route::get('laboratory/excel',  [ReportController::class, 'laboratoryExcel'])->name('reports.laboratory.excel');
    });
});

require __DIR__ . '/settings.php';
