<?php

namespace App\Support;

use App\Models\Batch;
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
                'code' => $i->product?->sku,
                'laboratory' => $i->product?->laboratory?->name,
                'quantity' => $i->quantity,
                'confirmed_quantity' => $i->confirmed_quantity,
                'unit_price' => (float) $i->unit_price,
                // Solo para almacén: stock físico y lo separado por otros pedidos
                'stock' => $reservedByOthers !== null ? (int) ($i->product?->current_stock ?? 0) : null,
                'reserved_others' => $reservedByOthers !== null ? (int) ($reservedByOthers[$i->product_id] ?? 0) : null,
                // Para preparar el pedido: código de barras y lotes en orden FEFO
                'barcode' => $reservedByOthers !== null ? $i->product?->barcode : null,
                'lots' => $reservedByOthers !== null && $i->product?->relationLoaded('activeBatches')
                    ? $i->product->activeBatches->map(fn (Batch $b) => [
                        'id' => $b->id,
                        'number' => $b->batch_number,
                        'expires' => $b->expiration_date?->toDateString(),
                        'quantity' => (int) $b->current_quantity,
                    ])->values()->all()
                    : null,
            ])->values()->all(),
        ];
    }
}
