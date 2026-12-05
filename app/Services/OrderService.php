<?php

namespace App\Services;

use App\Exceptions\BusinessRuleException;
use App\Models\Batch;
use App\Models\Client;
use App\Models\Order;
use App\Models\OrderItem;
use App\Models\Product;
use App\Models\User;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;

/**
 * Pedidos de representantes de ventas.
 *
 * - Stock original: lo que hay físicamente en almacén (product.current_stock).
 * - Stock referencial: original menos lo ya separado en pedidos pendientes o tomados,
 *   para que dos representantes no separen lo mismo.
 */
class OrderService
{
    public function __construct(private DepartureService $departures) {}

    /**
     * Unidades separadas en pedidos abiertos, por producto.
     *
     * @param  list<int>|null  $productIds
     * @return Collection<int, int> product_id => unidades
     */
    public function reserved(?array $productIds = null, ?int $exceptOrderId = null): Collection
    {
        return OrderItem::query()
            ->join('orders', 'orders.id', '=', 'order_items.order_id')
            ->whereIn('orders.status', Order::OPEN)
            ->when($productIds !== null, fn ($q) => $q->whereIn('order_items.product_id', $productIds))
            ->when($exceptOrderId, fn ($q) => $q->where('orders.id', '!=', $exceptOrderId))
            ->groupBy('order_items.product_id')
            ->selectRaw('order_items.product_id, SUM(order_items.quantity) as total')
            ->pluck('total', 'order_items.product_id')
            ->map(fn ($v) => (int) $v);
    }

    /**
     * Crea un pedido. Cada cantidad debe caber en el stock referencial.
     *
     * @param  array{client_id:int, notes?:string|null, items: list<array{product_id:int, quantity:int}>}  $data
     */
    public function create(User $user, array $data): Order
    {
        // Un mismo producto repetido se suma en una sola línea
        $lines = collect($data['items'])
            ->groupBy('product_id')
            ->map(fn ($rows) => (int) $rows->sum('quantity'))
            ->filter(fn ($qty) => $qty > 0);

        if ($lines->isEmpty()) {
            throw new BusinessRuleException('Agrega al menos un producto al pedido.');
        }

        return DB::transaction(function () use ($user, $data, $lines) {
            // Bloquea los productos para que dos pedidos simultáneos no separen lo mismo
            $products = Product::whereIn('id', $lines->keys())->lockForUpdate()->get()->keyBy('id');
            $reserved = $this->reserved($lines->keys()->all());

            foreach ($lines as $productId => $qty) {
                $product = $products->get($productId);

                if (! $product || ! $product->is_active) {
                    throw new BusinessRuleException('Uno de los productos ya no está disponible.');
                }

                $available = max(0, $product->current_stock - ($reserved[$productId] ?? 0));

                if ($qty > $available) {
                    throw new BusinessRuleException($available > 0
                        ? "Solo quedan {$available} unidad(es) disponibles de {$product->name}."
                        : "{$product->name} ya no tiene stock disponible.");
                }
            }

            $order = Order::create([
                'order_number' => $this->nextNumber(),
                'client_id' => $data['client_id'],
                'user_id' => $user->id,
                'status' => 'pending',
                'notes' => $data['notes'] ?? null,
            ]);

            foreach ($lines as $productId => $qty) {
                $order->items()->create([
                    'product_id' => $productId,
                    'quantity' => $qty,
                    'unit_price' => $products[$productId]->sale_price ?? 0,
                ]);
            }

            return $order;
        });
    }

    /** El representante anula su pedido mientras sigue pendiente */
    public function cancel(Order $order): void
    {
        if (! $order->isPending()) {
            throw new BusinessRuleException('Solo se puede anular un pedido pendiente: almacén ya lo tomó.');
        }

        $order->update(['status' => 'cancelled', 'processed_at' => now()]);
    }

    /** Almacén toma el pedido para prepararlo */
    public function take(Order $order, User $user): void
    {
        DB::transaction(function () use ($order, $user) {
            $fresh = Order::whereKey($order->id)->lockForUpdate()->first();

            if (! $fresh->isPending()) {
                throw new BusinessRuleException('Este pedido ya fue tomado o atendido.');
            }

            $fresh->update(['status' => 'taken', 'taken_by' => $user->id, 'taken_at' => now()]);
        });
    }

    /** Almacén devuelve el pedido a pendientes (si lo tomó por error) */
    public function release(Order $order): void
    {
        if (! $order->isTaken()) {
            throw new BusinessRuleException('Solo se puede soltar un pedido tomado.');
        }

        $order->update(['status' => 'pending', 'taken_by' => null, 'taken_at' => null]);
    }

    /**
     * Confirma el pedido con las cantidades que almacén puede atender.
     * Genera y confirma la salida (lotes FEFO, kardex) para el cliente del pedido.
     *
     * @param  array<int, int>  $quantities  order_item_id => cantidad atendida (0 = no hay)
     */
    public function confirm(Order $order, User $user, array $quantities, ?string $notes = null): Order
    {
        return DB::transaction(function () use ($order, $user, $quantities, $notes) {
            $order = Order::whereKey($order->id)->lockForUpdate()->firstOrFail();

            if (! in_array($order->status, Order::OPEN, true)) {
                throw new BusinessRuleException('Este pedido ya fue atendido o anulado.');
            }

            $order->load('items.product', 'client');
            $details = [];
            $allFull = true;
            $any = false;

            foreach ($order->items as $item) {
                $wanted = max(0, min((int) ($quantities[$item->id] ?? 0), $item->quantity));

                // Reparte la cantidad entre los lotes activos y no vencidos, primero el que vence antes
                $batches = Batch::where('product_id', $item->product_id)
                    ->where('status', 'active')
                    ->where('current_quantity', '>', 0)
                    ->where(fn ($q) => $q->whereNull('expiration_date')->orWhereDate('expiration_date', '>=', now()->toDateString()))
                    ->orderByRaw('expiration_date IS NULL, expiration_date')
                    ->lockForUpdate()
                    ->get();

                $given = min($wanted, (int) $batches->sum('current_quantity'));
                $left = $given;

                foreach ($batches as $batch) {
                    if ($left <= 0) {
                        break;
                    }

                    $take = min($left, $batch->current_quantity);
                    $details[] = [
                        'product_id' => $item->product_id,
                        'batch_id' => $batch->id,
                        'quantity' => $take,
                        'unit_price' => (float) $item->unit_price,
                    ];
                    $left -= $take;
                }

                $item->update(['confirmed_quantity' => $given]);
                $allFull = $allFull && $given === $item->quantity;
                $any = $any || $given > 0;
            }

            $departureId = null;

            if ($any) {
                $departure = $this->departures->create([
                    ...$this->customer($order->client),
                    'departure_type' => 'sale',
                    'departure_date' => now()->toDateString(),
                    'notes' => trim("Pedido {$order->order_number}. ".($notes ?? '')),
                    'details' => $details,
                ]);
                $this->departures->confirm($departure);
                $departureId = $departure->id;
            }

            $order->update([
                'status' => ! $any ? 'rejected' : ($allFull ? 'confirmed' : 'partial'),
                'taken_by' => $order->taken_by ?? $user->id,
                'taken_at' => $order->taken_at ?? now(),
                'processed_at' => now(),
                'warehouse_notes' => $notes ?: (! $any ? 'Sin stock en almacén.' : null),
                'departure_id' => $departureId,
            ]);

            return $order->fresh('items');
        });
    }

    /** Almacén rechaza el pedido indicando el motivo */
    public function reject(Order $order, User $user, string $reason): void
    {
        if (! in_array($order->status, Order::OPEN, true)) {
            throw new BusinessRuleException('Este pedido ya fue atendido o anulado.');
        }

        $order->update([
            'status' => 'rejected',
            'taken_by' => $order->taken_by ?? $user->id,
            'processed_at' => now(),
            'warehouse_notes' => $reason,
        ]);
        $order->items()->update(['confirmed_quantity' => 0]);
    }

    /** @return array<string, string|null> */
    private function customer(Client $client): array
    {
        $document = trim((string) $client->document);

        return [
            'customer_name' => $client->name,
            'customer_document' => $document !== '' ? $document : null,
            'customer_document_type' => match (strlen($document)) {
                11 => 'ruc',
                8 => 'dni',
                0 => null,
                default => 'other',
            },
        ];
    }

    private function nextNumber(): string
    {
        $last = Order::latest('id')->value('order_number');
        $number = $last ? (int) substr($last, 4) + 1 : 1;

        return 'PED-'.str_pad((string) $number, 5, '0', STR_PAD_LEFT);
    }
}
