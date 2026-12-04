<?php

namespace App\Http\Controllers;

use App\Http\Requests\Product\StoreProductRequest;
use App\Http\Requests\Product\UpdateProductRequest;
use App\Models\Category;
use App\Models\Laboratory;
use App\Models\Product;
use App\Services\ProductService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class ProductController extends Controller
{
    public function __construct(private readonly ProductService $service) {}

    public function index(Request $request): Response
    {
        $this->authorize('products.view');

        $products = Product::with(['category', 'laboratory'])
            ->when($request->search, fn($q) => $q->search($request->search))
            ->when($request->category_id, fn($q) => $q->where('category_id', $request->category_id))
            ->when($request->laboratory_id, fn($q) => $q->where('laboratory_id', $request->laboratory_id))
            ->when($request->status === 'low_stock', fn($q) => $q->lowStock())
            ->when($request->status === 'out_of_stock', fn($q) => $q->where('current_stock', '<=', 0))
            ->when($request->active !== null, fn($q) => $q->where('is_active', $request->boolean('active')))
            ->latest()
            ->paginate(15)
            ->withQueryString();

        return Inertia::render('Products/index', [
            'products' => $products,
            'filters' => $request->only(['search', 'category_id', 'laboratory_id', 'status', 'active']),
            'categories' => Category::active()->select('id', 'name')->orderBy('name')->get(),
            'laboratories' => Laboratory::active()->select('id', 'name')->orderBy('name')->get(),
        ]);
    }

    /** Etiquetas con código de barras para imprimir (mismos filtros que la lista) */
    public function labels(Request $request): Response
    {
        $this->authorize('products.view');

        $query = Product::with('laboratory:id,name')
            ->where('is_active', true)
            ->when($request->search, fn ($q) => $q->search($request->search))
            ->when($request->category_id, fn ($q) => $q->where('category_id', $request->category_id))
            ->when($request->laboratory_id, fn ($q) => $q->where('laboratory_id', $request->laboratory_id))
            ->when($request->status === 'low_stock', fn ($q) => $q->lowStock())
            ->when($request->status === 'out_of_stock', fn ($q) => $q->where('current_stock', '<=', 0));

        return Inertia::render('Products/labels', [
            'total' => (clone $query)->count(),
            'products' => $query->orderBy('name')->limit(300)->get(['id', 'name', 'sku', 'barcode', 'laboratory_id'])
                ->map(fn (Product $p) => [
                    'id' => $p->id,
                    'name' => $p->name,
                    'sku' => $p->sku,
                    'barcode' => $p->barcode,
                    'laboratory' => $p->laboratory?->name,
                ]),
            'filters' => array_filter($request->only(['search', 'category_id', 'laboratory_id', 'status'])),
        ]);
    }

    public function store(StoreProductRequest $request): RedirectResponse
    {
        $this->service->create($request->validated());

        return back()->with('success', 'Producto creado correctamente.');
    }

    public function update(UpdateProductRequest $request, Product $product): RedirectResponse
    {
        $this->service->update($product, $request->validated());

        return back()->with('success', 'Producto actualizado correctamente.');
    }

    public function destroy(Product $product): RedirectResponse
    {
        $this->authorize('products.delete');

        $this->service->delete($product);

        return back()->with('success', 'Producto eliminado correctamente.');
    }

    /**
     * Búsqueda rápida de productos para el selector en el modal de salidas/ingresos.
     * Devuelve JSON con lotes activos incluidos.
     */
    public function search(Request $request): JsonResponse
    {
        $this->authorize('products.view');

        $products = Product::with(['activeBatches', 'laboratory'])
            ->active()
            ->when($request->get('q'), fn($q, $term) => $q->search($term))
            ->when($request->get('category_id'), fn($q, $catId) => $q->where('category_id', $catId))
            ->limit(15)
            ->get(['id', 'name', 'sku', 'barcode', 'sale_price', 'purchase_price', 'current_stock', 'laboratory_id']);

        return response()->json($products);
    }
}
