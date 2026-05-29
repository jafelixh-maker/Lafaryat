<?php

namespace App\Http\Controllers;

use App\Exports\ExpiringBatchesExport;
use App\Exports\KardexExport;
use App\Exports\LaboratoryExport;
use App\Exports\NoMovementExport;
use App\Exports\SalesExport;
use App\Exports\StockExport;
use App\Models\Batch;
use App\Models\Category;
use App\Models\Laboratory;
use App\Models\Product;
use App\Models\StockMovement;
use Barryvdh\DomPDF\Facade\Pdf;
use Illuminate\Http\Request;
use Illuminate\Http\Response;
use Inertia\Inertia;
use Maatwebsite\Excel\Facades\Excel;
use Symfony\Component\HttpFoundation\BinaryFileResponse;

class ReportController extends Controller
{
    public function index(Request $request): \Inertia\Response
    {
        $this->authorize('reports.view');

        return Inertia::render('Reports/index', [
            'products'     => Product::active()->select('id', 'name')->orderBy('name')->get(),
            'categories'   => Category::select('id', 'name')->orderBy('name')->get(),
            'laboratories' => Laboratory::select('id', 'name')->orderBy('name')->get(),
        ]);
    }

    // ── Stock ──────────────────────────────────────────────────────

    public function stockPdf(Request $request): Response
    {
        $this->authorize('reports.export');

        $products = Product::with(['category', 'laboratory'])
            ->active()
            ->when($request->category_id,   fn($q) => $q->where('category_id',   $request->category_id))
            ->when($request->laboratory_id, fn($q) => $q->where('laboratory_id', $request->laboratory_id))
            ->when($request->stock_status, function ($q) use ($request) {
                return match ($request->stock_status) {
                    'out'    => $q->where('current_stock', '<=', 0),
                    'low'    => $q->whereColumn('current_stock', '<=', 'min_stock')
                        ->where('current_stock', '>', 0)->where('min_stock', '>', 0),
                    'normal' => $q->where(fn($sq) => $sq->whereColumn('current_stock', '>', 'min_stock')
                        ->orWhere('min_stock', 0))
                        ->where('current_stock', '>', 0),
                    default  => $q,
                };
            })
            ->orderBy('name')
            ->get();

        $pdf = Pdf::loadView('pdf.stock', [
            'products'      => $products,
            'totalProducts' => $products->count(),
            'lowStock'      => $products->filter(fn($p) => $p->min_stock > 0 && $p->current_stock <= $p->min_stock)->count(),
            'outOfStock'    => $products->filter(fn($p) => $p->current_stock <= 0)->count(),
            'filters'       => [
                'category'   => $request->category_id   ? Category::find($request->category_id)?->name   : null,
                'laboratory' => $request->laboratory_id ? Laboratory::find($request->laboratory_id)?->name : null,
                'status'     => $request->stock_status,
            ],
        ])->setPaper('a4', 'landscape');

        return $pdf->download('stock-' . now()->format('Y-m-d') . '.pdf');
    }

    public function stockExcel(Request $request): BinaryFileResponse
    {
        $this->authorize('reports.export');

        return Excel::download(
            new StockExport(
                categoryId: $request->category_id   ? (int) $request->category_id   : null,
                laboratoryId: $request->laboratory_id ? (int) $request->laboratory_id : null,
                stockStatus: $request->stock_status,
            ),
            'stock-' . now()->format('Y-m-d') . '.xlsx'
        );
    }

    // ── Kardex ─────────────────────────────────────────────────────

    public function kardexPdf(Request $request): Response
    {
        $this->authorize('reports.export');

        $movements = StockMovement::with(['product', 'batch', 'user'])
            ->when($request->product_id, fn($q) => $q->where('product_id', $request->product_id))
            ->when($request->type,       fn($q) => $q->where('type', $request->type))
            ->when($request->date_from,  fn($q) => $q->whereDate('moved_at', '>=', $request->date_from))
            ->when($request->date_to,    fn($q) => $q->whereDate('moved_at', '<=', $request->date_to))
            ->orderBy('moved_at', 'desc')
            ->get();

        $product = $request->product_id
            ? Product::find($request->product_id)?->name
            : null;

        $pdf = Pdf::loadView('pdf.kardex', [
            'movements' => $movements,
            'filters'   => [
                'product'   => $product,
                'date_from' => $request->date_from,
                'date_to'   => $request->date_to,
                'type'      => $request->type,
            ],
        ])->setPaper('a4', 'landscape');

        return $pdf->download('kardex-' . now()->format('Y-m-d') . '.pdf');
    }

    public function kardexExcel(Request $request): BinaryFileResponse
    {
        $this->authorize('reports.export');

        return Excel::download(
            new KardexExport(
                productId: $request->product_id ? (int) $request->product_id : null,
                dateFrom: $request->date_from,
                dateTo: $request->date_to,
                type: $request->type,
            ),
            'kardex-' . now()->format('Y-m-d') . '.xlsx'
        );
    }

    // ── Lotes por vencer ───────────────────────────────────────────

    public function expiringPdf(Request $request): Response
    {
        $this->authorize('reports.export');

        $days    = (int) ($request->days ?? 90);
        $batches = Batch::with(['product.laboratory', 'product.category'])
            ->active()
            ->expiringWithin($days)
            ->orderBy('expiration_date')
            ->get();

        $pdf = Pdf::loadView('pdf.expiring', [
            'batches' => $batches,
            'days'    => $days,
        ])->setPaper('a4', 'portrait');

        return $pdf->download('lotes-por-vencer-' . now()->format('Y-m-d') . '.pdf');
    }

    public function expiringExcel(Request $request): BinaryFileResponse
    {
        $this->authorize('reports.export');

        $days = (int) ($request->days ?? 90);

        return Excel::download(
            new ExpiringBatchesExport($days),
            'lotes-por-vencer-' . now()->format('Y-m-d') . '.xlsx'
        );
    }

    // ── Ventas por período ─────────────────────────────────────────

    public function salesPdf(Request $request): Response
    {
        $this->authorize('reports.export');

        $movements = StockMovement::with(['product.category', 'batch', 'user'])
            ->where('type', 'exit')
            ->when($request->product_id,  fn($q) => $q->where('product_id', $request->product_id))
            ->when($request->category_id, fn($q) => $q->whereHas(
                'product',
                fn($p) =>
                $p->where('category_id', $request->category_id)
            ))
            ->when($request->date_from,   fn($q) => $q->whereDate('moved_at', '>=', $request->date_from))
            ->when($request->date_to,     fn($q) => $q->whereDate('moved_at', '<=', $request->date_to))
            ->orderBy('moved_at', 'desc')
            ->get();

        // Calcular totales
        $totalUnits    = $movements->sum(fn($m) => abs($m->quantity));
        $totalRevenue  = $movements->sum(fn($m) => abs($m->quantity) * ($m->product?->sale_price ?? 0));
        $totalTxns     = $movements->count();

        // Resumen por producto
        $summary = $movements->groupBy('product_id')->map(function ($group) {
            $first = $group->first();
            return [
                'name'     => $first->product?->name ?? '—',
                'category' => $first->product?->category?->name ?? '—',
                'qty'      => $group->sum(fn($m) => abs($m->quantity)),
                'total'    => $group->sum(fn($m) => abs($m->quantity) * ($m->product?->sale_price ?? 0)),
            ];
        })->sortByDesc('qty')->values();

        $pdf = Pdf::loadView('pdf.sales', [
            'movements'    => $movements,
            'summary'      => $summary,
            'totalUnits'   => $totalUnits,
            'totalRevenue' => $totalRevenue,
            'totalTxns'    => $totalTxns,
            'filters'      => [
                'product'   => $request->product_id  ? Product::find($request->product_id)?->name   : null,
                'category'  => $request->category_id ? Category::find($request->category_id)?->name : null,
                'date_from' => $request->date_from,
                'date_to'   => $request->date_to,
            ],
        ])->setPaper('a4', 'landscape');

        return $pdf->download('ventas-' . now()->format('Y-m-d') . '.pdf');
    }

    public function salesExcel(Request $request): BinaryFileResponse
    {
        $this->authorize('reports.export');

        return Excel::download(
            new SalesExport(
                dateFrom: $request->date_from,
                dateTo: $request->date_to,
                productId: $request->product_id  ? (int) $request->product_id  : null,
                categoryId: $request->category_id ? (int) $request->category_id : null,
            ),
            'ventas-' . now()->format('Y-m-d') . '.xlsx'
        );
    }

    // ── Sin movimiento ─────────────────────────────────────────────

    public function noMovementPdf(Request $request): Response
    {
        $this->authorize('reports.export');

        $days  = (int) ($request->days ?? 90);
        $since = \Carbon\Carbon::today()->subDays($days);

        $activeIds = StockMovement::where('moved_at', '>=', $since)->pluck('product_id')->unique();

        $products = Product::with(['category', 'laboratory'])
            ->active()
            ->whereNotIn('id', $activeIds)
            ->when($request->category_id,   fn($q) => $q->where('category_id',   $request->category_id))
            ->when($request->laboratory_id, fn($q) => $q->where('laboratory_id', $request->laboratory_id))
            ->orderBy('name')
            ->get();

        $totalValue = $products->sum(fn($p) => $p->purchase_price * $p->current_stock);

        $pdf = Pdf::loadView('pdf.no-movement', [
            'products'   => $products,
            'days'       => $days,
            'totalValue' => $totalValue,
            'filters'    => [
                'category'   => $request->category_id   ? Category::find($request->category_id)?->name   : null,
                'laboratory' => $request->laboratory_id ? Laboratory::find($request->laboratory_id)?->name : null,
            ],
        ])->setPaper('a4', 'portrait');

        return $pdf->download('sin-movimiento-' . now()->format('Y-m-d') . '.pdf');
    }

    public function noMovementExcel(Request $request): BinaryFileResponse
    {
        $this->authorize('reports.export');

        $days = (int) ($request->days ?? 90);

        return Excel::download(
            new NoMovementExport(
                days: $days,
                categoryId: $request->category_id   ? (int) $request->category_id   : null,
                laboratoryId: $request->laboratory_id ? (int) $request->laboratory_id : null,
            ),
            'sin-movimiento-' . now()->format('Y-m-d') . '.xlsx'
        );
    }

    // ── Por laboratorio ────────────────────────────────────────────

    public function laboratoryPdf(Request $request): Response
    {
        $this->authorize('reports.export');

        $dateFrom = $request->date_from;
        $dateTo   = $request->date_to;

        $laboratories = Laboratory::with([
            'products' => fn($q) =>
            $q->active()
                ->with('category')
                ->withCount(['stockMovements as sales_qty' => function ($sq) use ($dateFrom, $dateTo) {
                    $sq->where('type', 'exit')
                        ->when($dateFrom, fn($q) => $q->whereDate('moved_at', '>=', $dateFrom))
                        ->when($dateTo,   fn($q) => $q->whereDate('moved_at', '<=', $dateTo));
                }])
        ])
            ->when($request->laboratory_id, fn($q) => $q->where('id', $request->laboratory_id))
            ->orderBy('name')
            ->get();

        $pdf = Pdf::loadView('pdf.laboratory', [
            'laboratories' => $laboratories,
            'filters'      => [
                'laboratory' => $request->laboratory_id
                    ? Laboratory::find($request->laboratory_id)?->name
                    : null,
                'date_from' => $dateFrom,
                'date_to'   => $dateTo,
            ],
        ])->setPaper('a4', 'landscape');

        return $pdf->download('por-laboratorio-' . now()->format('Y-m-d') . '.pdf');
    }

    public function laboratoryExcel(Request $request): BinaryFileResponse
    {
        $this->authorize('reports.export');

        return Excel::download(
            new LaboratoryExport(
                laboratoryId: $request->laboratory_id ? (int) $request->laboratory_id : null,
                dateFrom: $request->date_from,
                dateTo: $request->date_to,
            ),
            'por-laboratorio-' . now()->format('Y-m-d') . '.xlsx'
        );
    }
}
