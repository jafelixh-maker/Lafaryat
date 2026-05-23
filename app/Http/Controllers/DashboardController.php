<?php

namespace App\Http\Controllers;

use App\Models\Batch;
use App\Models\Departure;
use App\Models\Entry;
use App\Models\Product;
use App\Models\StockMovement;
use Carbon\Carbon;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class DashboardController extends Controller
{
    public function index(): Response
    {
        // ── KPIs ──────────────────────────────────────────────────
        $totalProducts   = Product::active()->count();
        $lowStockCount   = Product::active()->lowStock()->count();
        $outOfStockCount = Product::active()->where('current_stock', '<=', 0)->count();
        $expiringCount   = Batch::active()->expiringWithin(30)->count();

        // Ingresos y salidas del mes actual
        $startOfMonth = Carbon::now()->startOfMonth();
        $endOfMonth   = Carbon::now()->endOfMonth();

        $entriesThisMonth = Entry::confirmed()
            ->whereBetween('entry_date', [$startOfMonth, $endOfMonth])
            ->count();

        $departuresThisMonth = Departure::confirmed()
            ->whereBetween('departure_date', [$startOfMonth, $endOfMonth])
            ->count();

        $salesThisMonth = Departure::confirmed()
            ->sales()
            ->whereBetween('departure_date', [$startOfMonth, $endOfMonth])
            ->sum('total_amount');

        // ── Alertas: productos con stock bajo ──────────────────────
        $lowStockProducts = Product::with('laboratory')
            ->active()
            ->lowStock()
            ->orderBy('current_stock')
            ->limit(8)
            ->get(['id', 'name', 'current_stock', 'min_stock', 'laboratory_id']);

        // ── Alertas: lotes próximos a vencer (30 días) ─────────────
        $expiringBatches = Batch::with('product.laboratory')
            ->active()
            ->expiringWithin(30)
            ->orderBy('expiration_date')
            ->limit(8)
            ->get(['id', 'product_id', 'batch_number', 'expiration_date', 'current_quantity']);

        // ── Últimos movimientos ────────────────────────────────────
        $recentMovements = StockMovement::with(['product', 'user'])
            ->orderBy('moved_at', 'desc')
            ->limit(8)
            ->get(['id', 'product_id', 'type', 'quantity', 'reference', 'user_id', 'moved_at']);

        return Inertia::render('Dashboard/index', [
            'kpis' => [
                'total_products'       => $totalProducts,
                'low_stock_count'      => $lowStockCount,
                'out_of_stock_count'   => $outOfStockCount,
                'expiring_count'       => $expiringCount,
                'entries_this_month'   => $entriesThisMonth,
                'departures_this_month' => $departuresThisMonth,
                'sales_this_month'     => (float) $salesThisMonth,
            ],
            'lowStockProducts' => $lowStockProducts,
            'expiringBatches'  => $expiringBatches,
            'recentMovements'  => $recentMovements,
        ]);
    }
}
