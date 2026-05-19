<?php

namespace App\Services;

use App\Models\Batch;
use App\Models\Product;

class BatchService
{
    public function create(array $data): Batch
    {
        $batch = Batch::create([
            'product_id' => $data['product_id'],
            'batch_number' => $data['batch_number'],
            'manufacturing_date' => $data['manufacturing_date'] ?? null,
            'expiration_date' => $data['expiration_date'],
            'initial_quantity' => $data['initial_quantity'],
            'current_quantity' => $data['initial_quantity'], // Al crear manual, stock disponible de inmediato
            'status' => 'active',
        ]);

        // Recalcula el stock del producto
        $batch->product->recalculateStock();

        return $batch;
    }

    public function update(Batch $batch, array $data): Batch
    {
        // No se permite modificar initial_quantity ni current_quantity directamente
        $allowed = [
            'batch_number',
            'manufacturing_date',
            'expiration_date',
            'status',
        ];

        $batch->update(array_intersect_key($data, array_flip($allowed)));

        return $batch->fresh(['product']);
    }

    public function recall(Batch $batch): void
    {
        if ($batch->status === 'recalled') {
            throw new \Exception('El lote ya está marcado como retirado.');
        }

        $batch->update(['status' => 'recalled']);

        // Recalcula el stock del producto descontando este lote
        $batch->product->recalculateStock();
    }

    /**
     * Actualiza automáticamente lotes vencidos.
     * Se puede llamar desde un Command/Schedule diario.
     */
    public function markExpiredBatches(): int
    {
        $count = Batch::expiredButActive()->count();

        Batch::expiredButActive()->update(['status' => 'expired']);

        // Recalcula stock de los productos afectados
        $productIds = Batch::where('status', 'expired')
            ->whereDate('expiration_date', '<', now())
            ->pluck('product_id')
            ->unique();

        Product::whereIn('id', $productIds)->each(
            fn (Product $p) => $p->recalculateStock()
        );

        return $count;
    }
}
