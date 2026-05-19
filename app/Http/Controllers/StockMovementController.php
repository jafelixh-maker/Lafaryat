<?php

namespace App\Http\Controllers;

use App\Models\Batch;
use App\Models\Product;
use App\Models\StockMovement;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class StockMovementController extends Controller
{
    /**
     * Historial general de movimientos (Kardex global).
     */
    public function index(Request $request): Response
    {
        $this->authorize('stock_movements.view');

        $movements = StockMovement::with(['product', 'batch', 'user'])
            ->when($request->product_id, fn ($q) => $q->where('product_id', $request->product_id))
            ->when($request->batch_id, fn ($q) => $q->where('batch_id', $request->batch_id))
            ->when($request->type, fn ($q) => $q->where('type', $request->type))
            ->when($request->user_id, fn ($q) => $q->where('user_id', $request->user_id))
            ->when($request->date_from, fn ($q) => $q->whereDate('moved_at', '>=', $request->date_from))
            ->when($request->date_to, fn ($q) => $q->whereDate('moved_at', '<=', $request->date_to))
            ->orderBy('moved_at', 'desc')
            ->paginate(20)
            ->withQueryString();

        return Inertia::render('StockMovements/index', [
            'movements' => $movements,
            'filters' => $request->only([
                'product_id',
                'batch_id',
                'type',
                'user_id',
                'date_from',
                'date_to',
            ]),
            'products' => Product::active()->select('id', 'name')->orderBy('name')->get(),
            'types' => [
                ['value' => 'entry',      'label' => 'Ingreso'],
                ['value' => 'exit',       'label' => 'Salida / Venta'],
                ['value' => 'transfer',   'label' => 'Transferencia'],
                ['value' => 'loss',       'label' => 'Merma'],
                ['value' => 'expired',    'label' => 'Baja por vencimiento'],
                ['value' => 'adjustment', 'label' => 'Ajuste de inventario'],
            ],
        ]);
    }

    /**
     * Kardex por producto específico — útil para ver el historial
     * de un producto desde su ficha en Products/Show.
     */
    public function byProduct(Request $request, Product $product): Response
    {
        $this->authorize('stock_movements.view');

        $movements = StockMovement::with(['batch', 'user'])
            ->where('product_id', $product->id)
            ->when($request->batch_id, fn ($q) => $q->where('batch_id', $request->batch_id))
            ->when($request->type, fn ($q) => $q->where('type', $request->type))
            ->when($request->date_from, fn ($q) => $q->whereDate('moved_at', '>=', $request->date_from))
            ->when($request->date_to, fn ($q) => $q->whereDate('moved_at', '<=', $request->date_to))
            ->orderBy('moved_at', 'desc')
            ->paginate(20)
            ->withQueryString();

        return Inertia::render('StockMovements/ByProduct', [
            'product' => $product->load(['category', 'laboratory']),
            'movements' => $movements,
            'filters' => $request->only(['batch_id', 'type', 'date_from', 'date_to']),
            'batches' => $product->batches()->select('id', 'batch_number', 'status')->get(),
        ]);
    }

    /**
     * Kardex por lote específico.
     */
    public function byBatch(Request $request, Batch $batch): Response
    {
        $this->authorize('stock_movements.view');

        $movements = StockMovement::with(['user'])
            ->where('batch_id', $batch->id)
            ->orderBy('moved_at', 'desc')
            ->paginate(20)
            ->withQueryString();

        return Inertia::render('StockMovements/ByBatch', [
            'batch' => $batch->load('product'),
            'movements' => $movements,
        ]);
    }
}
