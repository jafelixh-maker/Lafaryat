<?php

namespace App\Http\Controllers;

use App\Models\Category;
use App\Models\Client;
use App\Models\Laboratory;
use App\Models\Order;
use App\Models\Product;
use App\Services\OrderService;
use App\Support\OrderPresenter;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

/**
 * Pedidos del representante de ventas: ve el stock y separa productos.
 */
class OrderController extends Controller
{
    public function __construct(private OrderService $service)
    {
    }

    public function index(Request $request): Response
    {
        $this->authorize('orders.view');

        $products = Product::query()
            ->active()
            ->with(['laboratory:id,name', 'category:id,name'])
            ->select('id', 'name', 'sku', 'presentation', 'concentration', 'laboratory_id', 'category_id', 'sale_price', 'current_stock')
            ->orderBy('name')
            ->get();

        $reserved = $this->service->reserved();

        return Inertia::render('Orders/index', [
            'products' => $products->map(fn (Product $p) => [
                'id' => $p->id,
                'name' => $p->name,
                'code' => $p->sku,
                'detail' => trim(implode(' ', array_filter([$p->presentation, $p->concentration]))),
                'laboratory_id' => $p->laboratory_id,
                'laboratory' => $p->laboratory?->name,
                'category_id' => $p->category_id,
                'category' => $p->category?->name,
                'price' => (float) $p->sale_price,
                'stock' => (int) $p->current_stock,
                'available' => max(0, $p->current_stock - ($reserved[$p->id] ?? 0)),
            ]),
            'laboratories' => Laboratory::active()->orderBy('name')->get(['id', 'name']),
            'categories' => Category::active()->orderBy('name')->get(['id', 'name']),
            'clients' => Client::where('is_active', true)->orderBy('name')->get(['id', 'name', 'document', 'province']),
            'orders' => $this->ordersFor($request),
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $this->authorize('orders.create');

        $data = $request->validate([
            'client_id' => ['required', Rule::exists('clients', 'id')->whereNull('deleted_at')->where('is_active', true)],
            'notes' => ['nullable', 'string', 'max:500'],
            'items' => ['required', 'array', 'min:1', 'max:200'],
            'items.*.product_id' => ['required', 'integer', 'exists:products,id'],
            'items.*.quantity' => ['required', 'integer', 'min:1', 'max:100000'],
        ], [
            'client_id.required' => 'Elige el cliente del pedido.',
            'client_id.exists' => 'El cliente elegido no existe o está inactivo.',
            'items.required' => 'Agrega al menos un producto al pedido.',
            'items.min' => 'Agrega al menos un producto al pedido.',
        ]);

        $order = $this->service->create($request->user(), $data);

        return back()->with('success', "Pedido {$order->order_number} enviado a almacén.");
    }

    public function cancel(Request $request, Order $order): RedirectResponse
    {
        $this->authorize('orders.cancel');

        // Cada representante anula solo sus pedidos
        abort_unless($order->user_id === $request->user()->id || $request->user()->isSuperAdmin(), 403);

        $this->service->cancel($order);

        return back()->with('success', "Pedido {$order->order_number} anulado.");
    }

    /** Pedidos del representante (el super admin ve todos) */
    private function ordersFor(Request $request): array
    {
        return Order::query()
            ->when(! $request->user()->isSuperAdmin(), fn ($q) => $q->where('user_id', $request->user()->id))
            ->with(['client:id,name,province', 'items.product:id,name,laboratory_id', 'items.product.laboratory:id,name', 'taker:id,name'])
            ->latest('id')
            ->limit(50)
            ->get()
            ->map(fn (Order $o) => OrderPresenter::present($o))
            ->all();
    }
}
