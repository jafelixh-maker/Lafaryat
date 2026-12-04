<?php

namespace App\Services;

use App\Models\Batch;
use App\Models\Product;

class BatchService
{
    public function create(array $data): Batch
    {
        $batch = Batch::create([
            'product_id'         => $data['product_id'],
            'batch_number'       => $data['batch_number'],
            'manufacturing_date' => $data['manufacturing_date'] ?? null,
            'expiration_date'    => $data['expiration_date'],
            'initial_quantity'   => $data['initial_quantity'],
            'current_quantity'   => $data['initial_quantity'],
            'status'             => 'active',
        ]);

        $batch->product->recalculateStock();

        return $batch;
    }

    public function update(Batch $batch, array $data): Batch
    {
        $allowed = ['batch_number', 'manufacturing_date', 'expiration_date', 'status'];

        $batch->update(array_intersect_key($data, array_flip($allowed)));

        return $batch->fresh(['product']);
    }

    public function recall(Batch $batch): void
    {
        if ($batch->status === 'recalled') {
            throw new \App\Exceptions\BusinessRuleException('El lote ya está marcado como retirado.');
        }

        $batch->update(['status' => 'recalled']);

        $batch->product->recalculateStock();
    }

    /**
     * Marca como vencidos todos los lotes activos cuya fecha ya pasó.
     * Retorna la cantidad de lotes afectados.
     */
    public function markExpiredBatches(): int
    {
        // Obtener los product_ids ANTES de actualizar
        $productIds = Batch::expiredButActive()
            ->pluck('product_id')
            ->unique()
            ->values();

        // Actualizar status a expired
        $count = Batch::expiredButActive()->update(['status' => 'expired']);

        // Recalcular stock de los productos afectados
        if ($productIds->isNotEmpty()) {
            Product::whereIn('id', $productIds)
                ->each(fn(Product $p) => $p->recalculateStock());
        }

        return $count;
    }
}
