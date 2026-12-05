<?php

namespace App\Http\Controllers;

use App\Http\Requests\Batch\StoreBatchRequest;
use App\Http\Requests\Batch\UpdateBatchRequest;
use App\Models\Batch;
use App\Models\Product;
use App\Services\BatchService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class BatchController extends Controller
{
    public function __construct(private readonly BatchService $service) {}

    public function index(Request $request): Response
    {
        $this->authorize('batches.view');

        $batches = Batch::with(['product.laboratory', 'product.category'])
            ->when($request->search, fn ($q) => $q->where(fn ($q) => $q
                ->where('batch_number', 'like', "%{$request->search}%")
                ->orWhereHas('product', fn ($q) => $q->where('name', 'like', "%{$request->search}%"))))
            ->when($request->product_id, fn ($q) => $q->where('product_id', $request->product_id))
            // Sin filtro de estado se listan solo los lotes con unidades; los agotados, con el filtro "Agotado"
            ->when(
                $request->status,
                fn ($q) => $q->where('status', $request->status),
                fn ($q) => $q->where('status', '!=', 'depleted')->where('current_quantity', '>', 0),
            )
            ->when($request->expiring_within, fn ($q) => $q->expiringWithin((int) $request->expiring_within))
            ->orderByRaw('expiration_date IS NULL, expiration_date')
            ->orderByDesc('id')
            ->paginate(15)
            ->withQueryString();

        return Inertia::render('Batches/index', [
            'batches' => $batches,
            'filters' => $request->only(['search', 'product_id', 'status', 'expiring_within']),
            'products' => Product::active()->select('id', 'name')->orderBy('name')->get(),
        ]);
    }

    /**
     * Crear un lote manualmente (fuera de un ingreso).
     */
    public function store(StoreBatchRequest $request): RedirectResponse
    {
        $this->service->create($request->validated());

        return back()->with('success', 'Lote creado correctamente.');
    }

    /**
     * Actualizar datos del lote (fecha vencimiento, status, etc.)
     * No se puede modificar la cantidad directamente — eso es via ingresos/salidas.
     */
    public function update(UpdateBatchRequest $request, Batch $batch): RedirectResponse
    {
        $this->service->update($batch, $request->validated());

        return back()->with('success', 'Lote actualizado correctamente.');
    }

    /**
     * Marcar lote como recalled (retirado del mercado).
     */
    public function recall(Batch $batch): RedirectResponse
    {
        $this->authorize('batches.edit');

        $this->service->recall($batch);

        return back()->with('success', "Lote {$batch->batch_number} marcado como retirado.");
    }
}
