<?php

namespace App\Http\Controllers;

use App\Exports\ExpiringBatchesExport;
use App\Exports\KardexExport;
use App\Exports\LaboratoryReportExport;
use App\Exports\NoMovementExport;
use App\Exports\SalesReportExport;
use App\Exports\StockExport;
use App\Models\Batch;
use App\Models\Category;
use App\Models\Departure;
use App\Models\Entry;
use App\Models\Laboratory;
use App\Models\Product;
use App\Models\StockMovement;
use Barryvdh\DomPDF\Facade\Pdf;
use Carbon\Carbon;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Response;
use Illuminate\Support\Collection;
use Inertia\Inertia;
use Maatwebsite\Excel\Facades\Excel;
use Symfony\Component\HttpFoundation\BinaryFileResponse;

class ReportController extends Controller
{
    private const KARDEX_PDF_LIMIT = 1000;

    // ── Vista principal ────────────────────────────────────────────
    public function index(): \Inertia\Response
    {
        $this->authorize('reports.view');

        return Inertia::render('Reports/index', [
            'categories' => Category::active()->select('id', 'name')->orderBy('name')->get(),
            'laboratories' => Laboratory::active()->select('id', 'name')->orderBy('name')->get(),
            'products' => Product::active()->select('id', 'name')->orderBy('name')->get(),
        ]);
    }

    // ── Preview en pantalla ────────────────────────────────────────

    public function previewStock(Request $request): JsonResponse
    {
        $this->authorize('reports.view');

        $data = collect($this->getStockData($request));

        return response()->json([
            'data' => $data->values(),
            'by_laboratory' => $this->stockByLaboratory($data),
            'summary' => [
                'total' => $data->count(),
                'units' => (int) $data->sum('current_stock'),
                'low_stock' => $data->where('status', 'Stock bajo')->count(),
                'out' => $data->where('status', 'Sin stock')->count(),
                'normal' => $data->where('status', 'Normal')->count(),
            ],
        ]);
    }

    /**
     * Resumen del stock por laboratorio: productos, con stock, bajo mínimo, agotados y unidades.
     *
     * @param  Collection<int, array<string, mixed>>  $products
     * @return list<array<string, mixed>>
     */
    private function stockByLaboratory($products): array
    {
        return $products
            ->groupBy('laboratory')
            ->map(fn ($rows, $lab) => [
                'laboratory_id' => $rows->first()['laboratory_id'],
                'laboratory' => $lab,
                'products' => $rows->count(),
                'with_stock' => $rows->where('current_stock', '>', 0)->count(),
                'low' => $rows->where('status', 'Stock bajo')->count(),
                'out' => $rows->where('status', 'Sin stock')->count(),
                'units' => (int) $rows->sum('current_stock'),
            ])
            ->sortKeys()
            ->values()
            ->all();
    }

    public function previewKardex(Request $request): JsonResponse
    {
        $this->authorize('reports.view');

        $data = StockMovement::with(['product', 'batch', 'user'])
            ->when($request->product_id, fn ($q) => $q->where('product_id', $request->product_id))
            ->when($request->type, fn ($q) => $q->where('type', $request->type))
            ->when($request->date_from, fn ($q) => $q->whereDate('moved_at', '>=', $request->date_from))
            ->when($request->date_to, fn ($q) => $q->whereDate('moved_at', '<=', $request->date_to))
            ->orderBy('moved_at', 'desc')
            ->limit(200)
            ->get()
            ->map(fn ($m) => [
                'date' => Carbon::parse($m->moved_at)->format('d/m/Y H:i'),
                'type' => $m->type,
                'product' => $m->product?->name ?? '—',
                'batch' => $m->batch?->batch_number ?? '—',
                'reference' => $m->reference ?? '—',
                'quantity' => $m->quantity,
                'stock_before' => $m->stock_before,
                'stock_after' => $m->stock_after,
                'user' => $m->user?->name ?? '—',
            ]);

        return response()->json(['data' => $data, 'total' => $data->count()]);
    }

    public function previewExpiring(Request $request): JsonResponse
    {
        $this->authorize('reports.view');

        $days = (int) ($request->days ?? 90);

        $data = Batch::with(['product.laboratory', 'product.category'])
            ->active()
            ->orderBy('expiration_date')
            ->get()
            ->filter(fn ($b) => $b->expiration_date && Carbon::parse($b->expiration_date)->startOfDay()
                ->greaterThanOrEqualTo(Carbon::today())
                && Carbon::parse($b->expiration_date)->startOfDay()
                    ->lessThanOrEqualTo(Carbon::today()->addDays($days)))
            ->map(fn ($b) => [
                'product' => $b->product?->name ?? '—',
                'category' => $b->product?->category?->name ?? '—',
                'laboratory' => $b->product?->laboratory?->name ?? '—',
                'batch_number' => $b->batch_number,
                'expiration_date' => Carbon::parse($b->expiration_date)->format('d/m/Y'),
                'days_left' => (int) Carbon::today()->diffInDays($b->expiration_date, false),
                'quantity' => $b->current_quantity,
            ]);

        return response()->json(['data' => $data->values(), 'total' => $data->count()]);
    }

    public function previewSales(Request $request): JsonResponse
    {
        $this->authorize('reports.view');

        $from = $request->date_from ? Carbon::parse($request->date_from) : Carbon::now()->startOfMonth();
        $to = $request->date_to ? Carbon::parse($request->date_to) : Carbon::now()->endOfDay();

        $departures = Departure::confirmed()
            ->with(['user', 'details.product'])
            ->whereBetween('departure_date', [$from, $to])
            ->orderBy('departure_date', 'desc')
            ->get()
            ->map(fn ($d) => [
                'number' => $d->departure_number,
                'date' => Carbon::parse($d->departure_date)->format('d/m/Y'),
                'type' => $d->departure_type,
                'customer' => $d->customer_name ?? '—',
                'document' => $d->customer_document ?? '—',
                'items' => $d->details->count(),
                'total' => (float) $d->total_amount,
                'user' => $d->user?->name ?? '—',
            ]);

        $entries = Entry::confirmed()
            ->whereBetween('entry_date', [$from, $to])
            ->get();

        return response()->json([
            'departures' => $departures,
            'summary' => [
                'total_sales' => $departures->where('type', 'sale')->sum('total'),
                'total_departures' => $departures->count(),
                'total_entries' => $entries->count(),
                'total_purchased' => (float) $entries->sum('total_amount'),
            ],
        ]);
    }

    public function previewNoMovement(Request $request): JsonResponse
    {
        $this->authorize('reports.view');

        $days = (int) ($request->days ?? 30);
        $cutoff = Carbon::now()->subDays($days);

        // Productos que no tuvieron movimientos en X días
        $activeProductIds = StockMovement::where('moved_at', '>=', $cutoff)
            ->pluck('product_id')
            ->unique();

        $data = Product::with(['category', 'laboratory'])
            ->active()
            ->where('current_stock', '>', 0)
            ->whereNotIn('id', $activeProductIds)
            ->orderBy('name')
            ->get()
            ->map(fn ($p) => [
                'name' => $p->name,
                'category' => $p->category?->name ?? '—',
                'laboratory' => $p->laboratory?->name ?? '—',
                'current_stock' => $p->current_stock,
                'sale_price' => (float) $p->sale_price,
                'stock_value' => (float) ($p->current_stock * $p->sale_price),
                'last_movement' => StockMovement::where('product_id', $p->id)
                    ->latest('moved_at')
                    ->value('moved_at')
                    ? Carbon::parse(
                        StockMovement::where('product_id', $p->id)->latest('moved_at')->value('moved_at')
                    )->format('d/m/Y')
                    : 'Sin movimientos',
            ]);

        return response()->json(['data' => $data, 'total' => $data->count()]);
    }

    public function previewLaboratory(Request $request): JsonResponse
    {
        $this->authorize('reports.view');

        $from = $request->date_from ? Carbon::parse($request->date_from) : Carbon::now()->startOfMonth();
        $to = $request->date_to ? Carbon::parse($request->date_to) : Carbon::now()->endOfDay();

        $data = Laboratory::active()
            ->when($request->laboratory_id, fn ($q) => $q->where('id', $request->laboratory_id))
            ->withCount('products')
            ->get()
            ->map(fn ($lab) => [
                'name' => $lab->name,
                'ruc' => $lab->ruc ?? '—',
                'products' => $lab->products_count,
                'total_entries' => Entry::confirmed()
                    ->where('laboratory_id', $lab->id)
                    ->whereBetween('entry_date', [$from, $to])
                    ->count(),
                'total_purchased' => (float) Entry::confirmed()
                    ->where('laboratory_id', $lab->id)
                    ->whereBetween('entry_date', [$from, $to])
                    ->sum('total_amount'),
            ]);

        return response()->json(['data' => $data, 'total' => $data->count()]);
    }

    // ── Exportar PDF ───────────────────────────────────────────────

    public function stockPdf(Request $request): Response
    {
        @ini_set('memory_limit', '512M'); // dompdf con cientos de filas
        $this->authorize('reports.export');
        $products = $this->getStockData($request);
        $pdf = Pdf::loadView('pdf.stock', [
            'products' => $products,
            // Por laboratorio: los productos agrupados bajo cada laboratorio con su subtotal
            'groups' => $request->group === 'laboratory'
                ? collect($products)->groupBy('laboratory')->sortKeys()
                : null,
            'totalProducts' => count($products),
            'totalUnits' => collect($products)->sum('current_stock'),
            'lowStock' => collect($products)->where('status', 'Stock bajo')->count(),
            'outOfStock' => collect($products)->where('status', 'Sin stock')->count(),
            'filters' => $request->only(['category_id', 'laboratory_id', 'status']),
        ])->setPaper('a4', 'landscape');

        return $pdf->download('stock-'.now()->format('Y-m-d').'.pdf');
    }

    public function stockExcel(Request $request): BinaryFileResponse
    {
        $this->authorize('reports.export');

        return Excel::download(new StockExport($request->all()), 'stock-'.now()->format('Y-m-d').'.xlsx');
    }

    public function kardexPdf(Request $request): Response
    {
        @ini_set('memory_limit', '512M'); // dompdf con cientos de filas
        $this->authorize('reports.export');
        // Un PDF con miles de movimientos no sirve ni entra en memoria: se limita a los más recientes
        $all = collect($this->getKardexData($request));
        $movements = $all->take(self::KARDEX_PDF_LIMIT);
        $pdf = Pdf::loadView('pdf.kardex', [
            'movements' => $movements,
            'truncated' => $all->count() > self::KARDEX_PDF_LIMIT ? $all->count() : null,
            'filters' => [
                'product' => $request->product_id ? Product::find($request->product_id)?->name : null,
                'date_from' => $request->date_from,
                'date_to' => $request->date_to,
                'type' => $request->type,
            ],
        ])->setPaper('a4', 'landscape');

        return $pdf->download('kardex-'.now()->format('Y-m-d').'.pdf');
    }

    public function kardexExcel(Request $request): BinaryFileResponse
    {
        $this->authorize('reports.export');

        return Excel::download(
            new KardexExport($request->product_id, $request->date_from, $request->date_to, $request->type),
            'kardex-'.now()->format('Y-m-d').'.xlsx'
        );
    }

    public function expiringPdf(Request $request): Response
    {
        $this->authorize('reports.export');
        $days = (int) ($request->days ?? 90);
        $batches = Batch::with(['product.laboratory', 'product.category'])
            ->active()->expiringWithin($days)->orderBy('expiration_date')->get();
        $pdf = Pdf::loadView('pdf.expiring', ['batches' => $batches, 'days' => $days])
            ->setPaper('a4', 'portrait');

        return $pdf->download('lotes-por-vencer-'.now()->format('Y-m-d').'.pdf');
    }

    public function expiringExcel(Request $request): BinaryFileResponse
    {
        $this->authorize('reports.export');

        return Excel::download(
            new ExpiringBatchesExport((int) ($request->days ?? 90)),
            'lotes-por-vencer-'.now()->format('Y-m-d').'.xlsx'
        );
    }

    public function salesPdf(Request $request): Response
    {
        $this->authorize('reports.export');
        $from = $request->date_from ? Carbon::parse($request->date_from) : Carbon::now()->startOfMonth();
        $to = $request->date_to ? Carbon::parse($request->date_to) : Carbon::now()->endOfDay();
        $departures = Departure::confirmed()->with('user')->whereBetween('departure_date', [$from, $to])->orderBy('departure_date', 'desc')->get();
        $pdf = Pdf::loadView('pdf.sales', [
            'departures' => $departures,
            'from' => $from->format('d/m/Y'),
            'to' => $to->format('d/m/Y'),
            'total' => $departures->sum('total_amount'),
        ])->setPaper('a4', 'landscape');

        return $pdf->download('ventas-'.now()->format('Y-m-d').'.pdf');
    }

    public function salesExcel(Request $request): BinaryFileResponse
    {
        $this->authorize('reports.export');

        return Excel::download(new SalesReportExport($request->date_from, $request->date_to), 'ventas-'.now()->format('Y-m-d').'.xlsx');
    }

    public function noMovementPdf(Request $request): Response
    {
        $this->authorize('reports.export');
        $days = (int) ($request->days ?? 30);
        $cutoff = Carbon::now()->subDays($days);
        $activeIds = StockMovement::where('moved_at', '>=', $cutoff)->pluck('product_id')->unique();
        $products = Product::with(['category', 'laboratory'])->active()->where('current_stock', '>', 0)->whereNotIn('id', $activeIds)->orderBy('name')->get();
        $pdf = Pdf::loadView('pdf.no_movement', ['products' => $products, 'days' => $days])->setPaper('a4', 'landscape');

        return $pdf->download('sin-movimiento-'.now()->format('Y-m-d').'.pdf');
    }

    public function noMovementExcel(Request $request): BinaryFileResponse
    {
        $this->authorize('reports.export');

        return Excel::download(new NoMovementExport((int) ($request->days ?? 30)), 'sin-movimiento-'.now()->format('Y-m-d').'.xlsx');
    }

    public function laboratoryPdf(Request $request): Response
    {
        $this->authorize('reports.export');
        $from = $request->date_from ? Carbon::parse($request->date_from) : Carbon::now()->startOfMonth();
        $to = $request->date_to ? Carbon::parse($request->date_to) : Carbon::now()->endOfDay();
        $labs = Laboratory::active()->when($request->laboratory_id, fn ($q) => $q->where('id', $request->laboratory_id))->get();
        $pdf = Pdf::loadView('pdf.laboratory', ['laboratories' => $labs, 'from' => $from->format('d/m/Y'), 'to' => $to->format('d/m/Y')])->setPaper('a4', 'portrait');

        return $pdf->download('laboratorios-'.now()->format('Y-m-d').'.pdf');
    }

    public function laboratoryExcel(Request $request): BinaryFileResponse
    {
        $this->authorize('reports.export');

        return Excel::download(new LaboratoryReportExport($request->laboratory_id, $request->date_from, $request->date_to), 'laboratorios-'.now()->format('Y-m-d').'.xlsx');
    }

    // ── Helpers ───────────────────────────────────────────────────

    private function getStockData(Request $request): array
    {
        return Product::with(['category', 'laboratory'])
            ->active()
            ->when($request->category_id, fn ($q) => $q->where('category_id', $request->category_id))
            ->when($request->laboratory_id, fn ($q) => $q->where('laboratory_id', $request->laboratory_id))
            ->when($request->status === 'low_stock', fn ($q) => $q->lowStock()->where('current_stock', '>', 0))
            ->when($request->status === 'out_of_stock', fn ($q) => $q->where('current_stock', '<=', 0))
            ->when($request->status === 'normal', fn ($q) => $q->where('current_stock', '>', 0)->whereColumn('current_stock', '>', 'min_stock'))
            ->orderBy('name')
            ->get()
            ->map(fn ($p) => [
                'name' => $p->name,
                'category' => $p->category?->name ?? '—',
                'laboratory' => $p->laboratory?->name ?? '—',
                'laboratory_id' => $p->laboratory_id,
                'sku' => $p->sku ?? '—',
                'current_stock' => (int) $p->current_stock,
                'min_stock' => (int) $p->min_stock,
                'sale_price' => number_format((float) $p->sale_price, 2),
                'status' => $p->current_stock <= 0 ? 'Sin stock'
                    : ($p->min_stock > 0 && $p->current_stock <= $p->min_stock ? 'Stock bajo' : 'Normal'),
            ])->toArray();
    }

    private function getKardexData(Request $request): array
    {
        return StockMovement::with(['product', 'batch', 'user'])
            ->when($request->product_id, fn ($q) => $q->where('product_id', $request->product_id))
            ->when($request->type, fn ($q) => $q->where('type', $request->type))
            ->when($request->date_from, fn ($q) => $q->whereDate('moved_at', '>=', $request->date_from))
            ->when($request->date_to, fn ($q) => $q->whereDate('moved_at', '<=', $request->date_to))
            ->orderBy('moved_at', 'desc')
            ->get()
            ->map(fn ($m) => [
                'date' => Carbon::parse($m->moved_at)->format('d/m/Y H:i'),
                'type' => $m->type,
                'product' => $m->product?->name ?? '—',
                'batch' => $m->batch?->batch_number ?? '—',
                'reference' => $m->reference ?? '—',
                'quantity' => $m->quantity,
                'stock_before' => $m->stock_before,
                'stock_after' => $m->stock_after,
                'user' => $m->user?->name ?? '—',
            ])->toArray();
    }
}
