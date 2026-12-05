<?php

namespace App\Http\Controllers;

use App\Models\Batch;
use App\Models\Departure;
use App\Models\DepartureDetail;
use App\Models\Entry;
use App\Models\Product;
use App\Models\StockMovement;
use Carbon\Carbon;
use Carbon\CarbonPeriod;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Inertia\Inertia;
use Inertia\Response;

class DashboardController extends Controller
{
    public function index(Request $request): Response|RedirectResponse
    {
        $user = $request->user();

        if (! $user->can('departures.view') && ! $user->can('entries.view') && $user->can('orders.view')) {
            return redirect()->route('orders.index');
        }

        // ── Período seleccionado ───────────────────────────────────
        $period = $request->get('period', '1month');
        $dateRange = $this->getDateRange($period);
        $dateFrom = $dateRange['from'];
        $dateTo = $dateRange['to'];

        // ── KPIs ──────────────────────────────────────────────────
        $totalProducts = Product::active()->count();
        // Bajo mínimo pero con unidades; los agotados se cuentan aparte
        $lowStockCount = Product::active()->lowStock()->where('current_stock', '>', 0)->count();
        $outOfStockCount = Product::active()->where('current_stock', '<=', 0)->count();
        $expiringCount = Batch::expiringWithin(90)->where('current_quantity', '>', 0)->count();

        $entriesInPeriod = Entry::confirmed()
            ->whereBetween('entry_date', [$dateFrom, $dateTo])
            ->count();

        $departuresInPeriod = Departure::confirmed()
            ->whereBetween('departure_date', [$dateFrom, $dateTo])
            ->count();

        $salesInPeriod = Departure::confirmed()
            ->sales()
            ->whereBetween('departure_date', [$dateFrom, $dateTo])
            ->sum('total_amount');

        // ── Gráfico 1: Ingresos vs Salidas por mes ─────────────────
        $entriesVsDepartures = $this->getEntriesVsDeparturesByMonth($dateFrom, $dateTo);

        // ── Gráfico 2: Ventas por día de la semana ─────────────────
        $salesByWeekday = $this->getSalesByWeekday($dateFrom, $dateTo);

        // ── Gráfico 3: Top 10 productos más vendidos ───────────────
        $topProducts = $this->getTopProducts($dateFrom, $dateTo);

        // ── Gráfico 4: Stock crítico (barras horizontales) ─────────
        $criticalStock = $this->getCriticalStock();

        // ── Calendario: lotes por vencer ───────────────────────────
        $expiringCalendar = $this->getExpiringBatchesCalendar();

        // ── Alertas ────────────────────────────────────────────────
        $lowStockProducts = Product::with('laboratory')
            ->active()
            ->lowStock()
            ->orderByRaw('current_stock / min_stock')
            ->orderByDesc('min_stock')
            ->limit(40)
            ->get(['id', 'name', 'current_stock', 'min_stock', 'laboratory_id']);

        // Vencidos que aún tienen unidades (hay que retirarlos) y los que vencen en 30 días
        $expiringBatches = Batch::with('product.laboratory')
            ->whereIn('status', ['active', 'expired'])
            ->where('current_quantity', '>', 0)
            ->whereNotNull('expiration_date')
            ->whereDate('expiration_date', '<=', Carbon::today()->addDays(90))
            ->orderBy('expiration_date')
            ->limit(15)
            ->get(['id', 'product_id', 'batch_number', 'expiration_date', 'current_quantity', 'status']);

        // ── Últimos movimientos ────────────────────────────────────
        $recentMovements = StockMovement::with(['product', 'user'])
            ->orderBy('moved_at', 'desc')
            ->limit(15)
            ->get(['id', 'product_id', 'type', 'quantity', 'reference', 'user_id', 'moved_at']);

        // ── Stats de lotes ─────────────────────────────────────────
        $batchStats = [
            'active' => Batch::where('status', 'active')->count(),
            'expiring' => Batch::expiringWithin(90)->where('current_quantity', '>', 0)->count(),
            'expired' => Batch::where('status', 'expired')->count() + Batch::expiredButActive()->count(),
            'depleted' => Batch::where('status', 'depleted')->count(),
        ];

        return Inertia::render('Dashboard/index', [
            'period' => $period,
            'kpis' => [
                'total_products' => $totalProducts,
                'low_stock_count' => $lowStockCount,
                'out_of_stock_count' => $outOfStockCount,
                'expiring_count' => $expiringCount,
                'entries_in_period' => $entriesInPeriod,
                'departures_in_period' => $departuresInPeriod,
                'sales_in_period' => (float) $salesInPeriod,
            ],
            'charts' => [
                'entries_vs_departures' => $entriesVsDepartures,
                'sales_by_weekday' => $salesByWeekday,
                'top_products' => $topProducts,
                'critical_stock' => $criticalStock,
            ],
            'batchStats' => $batchStats,
            'expiringCalendar' => $expiringCalendar,
            'lowStockProducts' => $lowStockProducts,
            'expiringBatches' => $expiringBatches,
            'recentMovements' => $recentMovements,
        ]);
    }

    // ── Helpers ───────────────────────────────────────────────────

    private function getDateRange(string $period): array
    {
        return match ($period) {
            '1month' => ['from' => Carbon::now()->subMonth()->startOfDay(),   'to' => Carbon::now()->endOfDay()],
            '3months' => ['from' => Carbon::now()->subMonths(3)->startOfDay(), 'to' => Carbon::now()->endOfDay()],
            '6months' => ['from' => Carbon::now()->subMonths(6)->startOfDay(), 'to' => Carbon::now()->endOfDay()],
            'year' => ['from' => Carbon::now()->startOfYear(),              'to' => Carbon::now()->endOfDay()],
            default => ['from' => Carbon::now()->subMonth()->startOfDay(),   'to' => Carbon::now()->endOfDay()],
        };
    }

    private function getEntriesVsDeparturesByMonth($from, $to): array
    {
        $entries = Entry::confirmed()
            ->whereBetween('entry_date', [$from, $to])
            ->selectRaw($this->yearMonthExpression('entry_date').' as month, COUNT(*) as count, SUM(total_amount) as total')
            ->groupBy('month')
            ->orderBy('month')
            ->get()
            ->keyBy('month');

        $departures = Departure::confirmed()
            ->whereBetween('departure_date', [$from, $to])
            ->selectRaw($this->yearMonthExpression('departure_date').' as month, COUNT(*) as count, SUM(total_amount) as total')
            ->groupBy('month')
            ->orderBy('month')
            ->get()
            ->keyBy('month');

        // Generar todos los meses del rango
        $period = CarbonPeriod::create($from->copy()->startOfMonth(), '1 month', $to->copy()->startOfMonth());
        $result = [];

        foreach ($period as $date) {
            $month = $date->format('Y-m');
            $label = $date->locale('es')->isoFormat('MMM YYYY');
            $result[] = [
                'month' => $label,
                'ingresos' => (int) ($entries[$month]->count ?? 0),
                'salidas' => (int) ($departures[$month]->count ?? 0),
                'total_ingresos' => (float) ($entries[$month]->total ?? 0),
                'total_salidas' => (float) ($departures[$month]->total ?? 0),
            ];
        }

        return $result;
    }

    /**
     * Expresión SQL "YYYY-MM" para una columna de fecha, según el motor de BD.
     */
    private function yearMonthExpression(string $column): string
    {
        return match (DB::connection()->getDriverName()) {
            'mysql', 'mariadb' => "DATE_FORMAT({$column}, '%Y-%m')",
            'pgsql' => "TO_CHAR({$column}, 'YYYY-MM')",
            'sqlsrv' => "FORMAT({$column}, 'yyyy-MM')",
            default => "strftime('%Y-%m', {$column})",
        };
    }

    /**
     * Expresión SQL del día de la semana (0=Domingo ... 6=Sábado), según el motor de BD.
     */
    private function weekdayExpression(string $column): string
    {
        return match (DB::connection()->getDriverName()) {
            'mysql', 'mariadb' => "(DAYOFWEEK({$column}) - 1)",
            'pgsql' => "CAST(EXTRACT(DOW FROM {$column}) AS INTEGER)",
            'sqlsrv' => "((DATEPART(WEEKDAY, {$column}) + @@DATEFIRST - 1) % 7)",
            default => "CAST(strftime('%w', {$column}) AS INTEGER)",
        };
    }

    private function getSalesByWeekday($from, $to): array
    {
        $days = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'];

        $data = Departure::confirmed()
            ->sales()
            ->whereBetween('departure_date', [$from, $to])
            ->selectRaw($this->weekdayExpression('departure_date').' as weekday, COUNT(*) as count, SUM(total_amount) as total')
            ->groupBy('weekday')
            ->get()
            ->keyBy('weekday');

        $result = [];
        // weekdayExpression() devuelve 0=Dom, 1=Lun... en todos los motores; convertimos a Lun-Dom
        $order = [1, 2, 3, 4, 5, 6, 0];
        foreach ($order as $i => $sqlDay) {
            $result[] = [
                'day' => $days[$i],
                'count' => (int) ($data[$sqlDay]->count ?? 0),
                'total' => (float) ($data[$sqlDay]->total ?? 0),
            ];
        }

        return $result;
    }

    private function getTopProducts($from, $to): array
    {
        return DepartureDetail::join('departures', 'departure_details.departure_id', '=', 'departures.id')
            ->join('products', 'departure_details.product_id', '=', 'products.id')
            ->where('departures.status', 'confirmed')
            ->whereBetween('departures.departure_date', [$from, $to])
            ->selectRaw('products.name, SUM(departure_details.quantity) as total_qty, SUM(departure_details.subtotal) as total_amount')
            ->groupBy('products.id', 'products.name')
            ->orderByDesc('total_qty')
            ->limit(10)
            ->get()
            ->map(fn ($item) => [
                'name' => strlen($item->name) > 25 ? substr($item->name, 0, 25).'...' : $item->name,
                'qty' => (int) $item->total_qty,
                'amount' => (float) $item->total_amount,
            ])
            ->toArray();
    }

    /**
     * Productos bajo su stock mínimo para el gráfico: los que más rotan entre los
     * agotados y los que tienen menos stock respecto a su mínimo.
     */
    private function getCriticalStock(): array
    {
        $columns = ['id', 'name', 'current_stock', 'min_stock'];

        $out = Product::active()->lowStock()
            ->where('current_stock', '<=', 0)
            ->orderByDesc('min_stock')
            ->limit(2)
            ->get($columns);

        $low = Product::active()->lowStock()
            ->where('current_stock', '>', 0)
            ->orderByRaw('current_stock / min_stock')
            ->limit(6 - $out->count())
            ->get($columns);

        return $out->concat($low)
            ->map(fn ($p) => [
                'name' => $p->name,
                'stock' => (int) $p->current_stock,
                'min' => (int) $p->min_stock,
            ])
            ->values()
            ->all();
    }

    private function getExpiringBatchesCalendar(): array
    {
        $today = Carbon::today();
        $limit = Carbon::today()->addDays(92);

        // Traer TODOS los lotes activos y filtrar en PHP
        // Esto evita problemas de formato de fecha en SQLite
        $batches = Batch::with('product:id,name')
            ->where('status', 'active')
            ->get(['id', 'product_id', 'batch_number', 'expiration_date', 'current_quantity'])
            ->filter(function ($batch) use ($today, $limit) {
                if (! $batch->expiration_date) {
                    return false;
                }

                $expDate = Carbon::parse($batch->expiration_date)->startOfDay();

                return $expDate->greaterThanOrEqualTo($today)
                    && $expDate->lessThanOrEqualTo($limit);
            });

        Log::info('Calendar after PHP filter', [
            'count' => $batches->count(),
            'items' => $batches->map(fn ($b) => [
                'batch' => $b->batch_number,
                'raw_date' => $b->expiration_date,
                'parsed' => Carbon::parse($b->expiration_date)->format('Y-m-d'),
            ])->values()->toArray(),
        ]);

        if ($batches->isEmpty()) {
            return [];
        }

        return $batches
            ->groupBy(fn ($b) => Carbon::parse($b->expiration_date)->format('Y-m-d'))
            ->map(fn ($group, $date) => [
                'date' => $date,
                'count' => $group->count(),
                'batches' => $group->map(fn ($b) => [
                    'id' => $b->id,
                    'batch_number' => $b->batch_number,
                    'product_name' => $b->product->name ?? '—',
                    'quantity' => $b->current_quantity,
                ])->values()->toArray(),
            ])
            ->values()
            ->toArray();
    }
}
