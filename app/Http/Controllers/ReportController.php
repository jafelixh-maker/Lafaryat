<?php

namespace App\Http\Controllers;

use App\Exports\ExpiringBatchesExport;
use App\Exports\KardexExport;
use App\Exports\StockExport;
use App\Models\Batch;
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
            'products' => Product::active()->select('id', 'name')->orderBy('name')->get(),
        ]);
    }

    // ── Stock ──────────────────────────────────────────────────────

    public function stockPdf(): Response
    {
        $this->authorize('reports.export');

        $products = Product::with(['category', 'laboratory'])
            ->active()
            ->orderBy('name')
            ->get();

        $pdf = Pdf::loadView('pdf.stock', [
            'products'      => $products,
            'totalProducts' => $products->count(),
            'lowStock'      => $products->filter(fn($p) => $p->min_stock > 0 && $p->current_stock <= $p->min_stock)->count(),
            'outOfStock'    => $products->filter(fn($p) => $p->current_stock <= 0)->count(),
        ])->setPaper('a4', 'landscape');

        return $pdf->download('stock-' . now()->format('Y-m-d') . '.pdf');
    }

    public function stockExcel(): BinaryFileResponse
    {
        $this->authorize('reports.export');

        return Excel::download(
            new StockExport(),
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
}
