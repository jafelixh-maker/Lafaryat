<?php

namespace App\Http\Controllers;

use App\Models\Order;
use App\Services\OrderService;
use App\Support\OrderPresenter;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

/**
 * Almacén atiende los pedidos de los representantes (pestaña "Atender pedidos" en Salidas).
 */
class OrderProcessingController extends Controller
{
    public function __construct(private OrderService $service)
    {
    }

    public function index(Request $request): Response
    {
        $this->authorize('order_processing.view');

        $relations = [
            'client:id,name,province',
            'user:id,name',
            'taker:id,name',
            'items.product:id,name,sku,barcode,laboratory_id,current_stock',
            'items.product.laboratory:id,name',
        ];

        $open = Order::open()
            ->with([...$relations, 'items.product.activeBatches:id,product_id,batch_number,expiration_date,current_quantity'])
            ->oldest('id')
            ->get();

        $done = Order::whereNotIn('status', Order::OPEN)
            ->with($relations)
            ->latest('processed_at')
            ->limit(30)
            ->get();

        return Inertia::render('Departures/orders', [
            'open' => $open->map(fn (Order $o) => OrderPresenter::present(
                $o,
                $this->service->reserved($o->items->pluck('product_id')->all(), $o->id),
            ))->values(),
            'done' => $done->map(fn (Order $o) => OrderPresenter::present($o))->values(),
        ]);
    }

    public function take(Request $request, Order $order): RedirectResponse
    {
        $this->authorize('order_processing.confirm');
        $this->service->take($order, $request->user());

        return back()->with('success', "Tomaste el pedido {$order->order_number}.");
    }

    public function release(Order $order): RedirectResponse
    {
        $this->authorize('order_processing.confirm');
        $this->service->release($order);

        return back()->with('success', "El pedido {$order->order_number} volvió a pendientes.");
    }

    public function confirm(Request $request, Order $order): RedirectResponse
    {
        $this->authorize('order_processing.confirm');

        $data = $request->validate([
            'items' => ['required', 'array'],
            'items.*' => ['integer', 'min:0'],
            'notes' => ['nullable', 'string', 'max:500'],
        ]);

        $order = $this->service->confirm($order, $request->user(), $data['items'], $data['notes'] ?? null);

        $message = match ($order->status) {
            'confirmed' => "Pedido {$order->order_number} confirmado completo. Se registró la salida.",
            'partial' => "Pedido {$order->order_number} confirmado en parte. Se registró la salida de lo que había.",
            default => "Pedido {$order->order_number} sin stock: quedó rechazado.",
        };

        return back()->with('success', $message);
    }

    public function reject(Request $request, Order $order): RedirectResponse
    {
        $this->authorize('order_processing.confirm');

        $data = $request->validate([
            'reason' => ['required', 'string', 'max:500'],
        ], ['reason.required' => 'Escribe el motivo del rechazo.']);

        $this->service->reject($order, $request->user(), $data['reason']);

        return back()->with('success', "Pedido {$order->order_number} rechazado.");
    }
}
