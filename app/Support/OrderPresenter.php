<?php

namespace App\Support;

use App\Models\Order;
use App\Models\OrderItem;
use Illuminate\Support\Collection;

/**
 * Forma de un pedido para las pantallas (representante y almacén).
 */
class OrderPresenter
{
    /**
     * @param  Collection<int, int>|null  $reservedByOthers  product_id => unidades separadas en otros pedidos
     * @return array<string, mixed>
     */
    public static function present(Order $order, ?Collection $reservedByOthers = null): array
    {
        return [
            'id' => $order->id,
            'number' => $order->order_number,
            'status' => $order->status,
            'client' => $order->client?->name,
            'client_province' => $order->client?->province,
            'seller' => $order->user?->name,
            'taker' => $order->taker?->name,
            'taken_by' => $order->taken_by,
            'notes' => $order->notes,
            'warehouse_notes' => $order->warehouse_notes,
            'departure_id' => $order->departure_id,
            'created_at' => $order->created_at?->toIso8601String(),
            'processed_at' => $order->processed_at?->toIso8601String(),
            'total' => round((float) $order->items->sum(fn (OrderItem $i) => $i->quantity * $i->unit_price), 2),
            'items' => $order->items->map(fn (OrderItem $i) => [
                'id' => $i->id,
                'product_id' => $i->product_id,
                'product' => $i->product?->name,
                'laboratory' => $i->product?->laboratory?->name,
                'quantity' => $i->quantity,
                'confirmed_quantity' => $i->confirmed_quantity,
                'unit_price' => (float) $i->unit_price,
                // Solo para almacén: stock físico y lo separado por otros pedidos
                'stock' => $reservedByOthers !== null ? (int) ($i->product?->current_stock ?? 0) : null,
                'reserved_others' => $reservedByOthers !== null ? (int) ($reservedByOthers[$i->product_id] ?? 0) : null,
            ])->values()->all(),
        ];
    }
}
