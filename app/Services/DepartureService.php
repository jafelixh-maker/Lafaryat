<?php

namespace App\Services;

use App\Models\Batch;
use App\Models\Departure;
use App\Models\DepartureDetail;
use App\Models\StockMovement;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;

class DepartureService
{
    /**
     * Crea la salida con sus detalles en estado DRAFT.
     * No descuenta stock hasta confirmar.
     */
    public function create(array $data): Departure
    {
        return DB::transaction(function () use ($data) {
            $departure = Departure::create([
                'user_id' => Auth::id(),
                'departure_number' => $this->generateDepartureNumber(),
                'customer_document' => $data['customer_document'] ?? null,
                'customer_name' => $data['customer_name'] ?? null,
                'customer_document_type' => $data['customer_document_type'] ?? null,
                'departure_type' => $data['departure_type'] ?? 'sale',
                'departure_date' => $data['departure_date'],
                'status' => 'draft',
                'notes' => $data['notes'] ?? null,
            ]);

            foreach ($data['details'] as $item) {
                $this->validateBatchStock($item['batch_id'], $item['quantity']);

                DepartureDetail::create([
                    'departure_id' => $departure->id,
                    'product_id' => $item['product_id'],
                    'batch_id' => $item['batch_id'],
                    'quantity' => $item['quantity'],
                    'unit_price' => $item['unit_price'],
                    'subtotal' => $item['quantity'] * $item['unit_price'],
                ]);
            }

            $departure->recalculateTotal();

            return $departure;
        });
    }

    /**
     * Confirma la salida:
     * 1. Verifica que haya stock suficiente en cada lote
     * 2. Descuenta stock de cada lote
     * 3. Actualiza current_stock del producto
     * 4. Registra movimiento en stock_movements
     * 5. Marca lote como 'depleted' si llega a 0
     */
    public function confirm(Departure $departure): void
    {
        if (! $departure->isDraft()) {
            throw new \App\Exceptions\BusinessRuleException('Solo se pueden confirmar salidas en estado borrador.');
        }

        DB::transaction(function () use ($departure) {
            $departure->load('details.batch.product');

            foreach ($departure->details as $detail) {
                $batch = $detail->batch;

                // Verificación final de stock antes de descontar
                $this->validateBatchStock($batch->id, $detail->quantity);

                $stockBefore = $batch->current_quantity;

                // Descuenta el stock del lote
                $batch->decrement('current_quantity', $detail->quantity);
                $batch->refresh();

                // Marca el lote como agotado si llega a 0
                if ($batch->current_quantity <= 0) {
                    $batch->update(['status' => 'depleted']);
                }

                // Tipo de movimiento según el tipo de salida
                $movementType = match ($departure->departure_type) {
                    'sale' => 'exit',
                    'transfer' => 'transfer',
                    'loss' => 'loss',
                    'expired' => 'expired',
                    default => 'exit',
                };

                StockMovement::create([
                    'product_id' => $detail->product_id,
                    'batch_id' => $detail->batch_id,
                    'user_id' => Auth::id(),
                    'moveable_id' => $detail->id,
                    'moveable_type' => DepartureDetail::class,
                    'type' => $movementType,
                    'quantity' => -$detail->quantity,   // negativo = salida
                    'stock_before' => $stockBefore,
                    'stock_after' => $batch->current_quantity,
                    'reference' => $departure->departure_number,
                    'notes' => "Salida confirmada: {$departure->departure_number}",
                    'moved_at' => now(),
                ]);

                // Recalcula el stock del producto
                $detail->batch->product->recalculateStock();
            }

            $departure->update(['status' => 'confirmed']);
        });
    }

    /**
     * Cancela la salida.
     * Si estaba confirmada, repone el stock en cada lote.
     */
    public function cancel(Departure $departure): void
    {
        if ($departure->isCancelled()) {
            throw new \App\Exceptions\BusinessRuleException('La salida ya está anulada.');
        }

        DB::transaction(function () use ($departure) {
            if ($departure->isConfirmed()) {
                $departure->load('details.batch.product');

                foreach ($departure->details as $detail) {
                    $batch = $detail->batch;
                    $stockBefore = $batch->current_quantity;

                    $batch->increment('current_quantity', $detail->quantity);
                    $batch->refresh();

                    // Si el lote estaba agotado, vuelve a activo
                    if ($batch->status === 'depleted' && $batch->current_quantity > 0) {
                        $batch->update(['status' => 'active']);
                    }

                    StockMovement::create([
                        'product_id' => $detail->product_id,
                        'batch_id' => $detail->batch_id,
                        'user_id' => Auth::id(),
                        'moveable_id' => $detail->id,
                        'moveable_type' => DepartureDetail::class,
                        'type' => 'adjustment',
                        'quantity' => $detail->quantity,  // positivo (reposición)
                        'stock_before' => $stockBefore,
                        'stock_after' => $batch->current_quantity,
                        'reference' => $departure->departure_number,
                        'notes' => "Anulación de salida: {$departure->departure_number}",
                        'moved_at' => now(),
                    ]);

                    $detail->batch->product->recalculateStock();
                }
            }

            $departure->update(['status' => 'cancelled']);
        });
    }

    /**
     * Verifica que el lote tenga stock suficiente.
     */
    private function validateBatchStock(int $batchId, int $quantity): void
    {
        $batch = Batch::findOrFail($batchId);

        if ($batch->status !== 'active') {
            throw new \App\Exceptions\BusinessRuleException("El lote {$batch->batch_number} no está activo.");
        }

        if ($batch->current_quantity < $quantity) {
            throw new \App\Exceptions\BusinessRuleException(
                "Stock insuficiente en lote {$batch->batch_number}. ".
                    "Disponible: {$batch->current_quantity}, solicitado: {$quantity}."
            );
        }
    }

    /**
     * Genera el correlativo SAL-00001, SAL-00002, etc.
     */
    private function generateDepartureNumber(): string
    {
        $last = Departure::withTrashed()->latest('id')->value('departure_number');

        if (! $last) {
            return 'SAL-00001';
        }

        $number = (int) substr($last, 4) + 1;

        return 'SAL-'.str_pad($number, 5, '0', STR_PAD_LEFT);
    }
}
