<?php

namespace App\Services;

use App\Models\Batch;
use App\Models\Entry;
use App\Models\EntryDetail;
use App\Models\Product;
use App\Models\StockMovement;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;

class EntryService
{
    /**
     * Crea el ingreso con sus detalles y lotes en estado DRAFT.
     */
    public function create(array $data): Entry
    {
        return DB::transaction(function () use ($data) {
            // El laboratorio se toma del primer producto del ingreso
            $laboratoryId = $data['laboratory_id']
                ?? Product::whereKey($data['details'][0]['product_id'])->value('laboratory_id');

            $entry = Entry::create([
                'laboratory_id'  => $laboratoryId,
                'document_type'  => $data['document_type'] ?? null,
                'user_id'        => Auth::id(),
                'entry_number'   => $this->generateEntryNumber(),
                'invoice_number' => $data['invoice_number'] ?? null,
                'entry_date'     => $data['entry_date'],
                'status'         => 'draft',
                'notes'          => $data['notes'] ?? null,
            ]);

            foreach ($data['details'] as $detail) {
                $batch = $this->resolveOrCreateBatch($detail);

                EntryDetail::create([
                    'entry_id'   => $entry->id,
                    'product_id' => $detail['product_id'],
                    'batch_id'   => $batch->id,
                    'quantity'   => $detail['quantity'],
                    'unit_price' => $detail['unit_price'] ?? 0,
                    'subtotal'   => $detail['quantity'] * ($detail['unit_price'] ?? 0),
                ]);
            }

            $entry->recalculateTotal();

            return $entry;
        });
    }

    /**
     * Confirma el ingreso: suma stock a lotes y registra movimientos.
     */
    public function confirm(Entry $entry): void
    {
        if (! $entry->isDraft()) {
            throw new \App\Exceptions\BusinessRuleException('Solo se pueden confirmar ingresos en estado borrador.');
        }

        DB::transaction(function () use ($entry) {
            $entry->load('details.batch.product');

            foreach ($entry->details as $detail) {
                $batch       = $detail->batch;
                $stockBefore = $batch->current_quantity;

                $batch->increment('current_quantity', $detail->quantity);
                $batch->refresh();

                // Si el lote estaba agotado, vuelve a activo
                if ($batch->status === 'depleted') {
                    $batch->update(['status' => 'active']);
                }

                StockMovement::create([
                    'product_id'    => $detail->product_id,
                    'batch_id'      => $detail->batch_id,
                    'user_id'       => Auth::id(),
                    'moveable_id'   => $detail->id,
                    'moveable_type' => EntryDetail::class,
                    'type'          => 'entry',
                    'quantity'      => $detail->quantity,
                    'stock_before'  => $stockBefore,
                    'stock_after'   => $batch->current_quantity,
                    'reference'     => $entry->entry_number,
                    'notes'         => "Ingreso confirmado: {$entry->entry_number}",
                    'moved_at'      => now(),
                ]);

                $detail->batch->product->recalculateStock();
            }

            $entry->update(['status' => 'confirmed']);
        });
    }

    /**
     * Cancela el ingreso. Si estaba confirmado, revierte el stock.
     */
    public function cancel(Entry $entry): void
    {
        if ($entry->isCancelled()) {
            throw new \App\Exceptions\BusinessRuleException('El ingreso ya está anulado.');
        }

        DB::transaction(function () use ($entry) {
            if ($entry->isConfirmed()) {
                $entry->load('details.batch.product');

                foreach ($entry->details as $detail) {
                    $batch       = $detail->batch;
                    $stockBefore = $batch->current_quantity;

                    $batch->decrement('current_quantity', $detail->quantity);
                    $batch->refresh();

                    StockMovement::create([
                        'product_id'    => $detail->product_id,
                        'batch_id'      => $detail->batch_id,
                        'user_id'       => Auth::id(),
                        'moveable_id'   => $detail->id,
                        'moveable_type' => EntryDetail::class,
                        'type'          => 'adjustment',
                        'quantity'      => -$detail->quantity,
                        'stock_before'  => $stockBefore,
                        'stock_after'   => $batch->current_quantity,
                        'reference'     => $entry->entry_number,
                        'notes'         => "Anulación de ingreso: {$entry->entry_number}",
                        'moved_at'      => now(),
                    ]);

                    $detail->batch->product->recalculateStock();
                }
            }

            $entry->update(['status' => 'cancelled']);
        });
    }

    /**
     * Resuelve el lote:
     * - Si viene batch_id → usa el existente
     * - Si el lote ya existe por product_id + batch_number → lo reutiliza
     * - Si no existe → lo crea
     */
    private function resolveOrCreateBatch(array $detail): Batch
    {
        // Caso 1: viene batch_id explícito
        if (! empty($detail['batch_id'])) {
            return Batch::findOrFail($detail['batch_id']);
        }

        // Caso 2: busca si ya existe el lote por número + producto
        $existing = Batch::where('product_id', $detail['product_id'])
            ->where('batch_number', $detail['batch_number'])
            ->first();

        if ($existing) {
            return $existing;
        }

        // Caso 3: crea el lote nuevo
        return Batch::create([
            'product_id'         => $detail['product_id'],
            'batch_number'       => $detail['batch_number'],
            'manufacturing_date' => $detail['manufacturing_date'] ?? null,
            'expiration_date'    => $detail['expiration_date'],
            'initial_quantity'   => $detail['quantity'],
            'current_quantity'   => 0, // se suma al confirmar
            'status'             => 'active',
        ]);
    }

    /**
     * Genera correlativo ENG-00001, ENG-00002, etc.
     */
    private function generateEntryNumber(): string
    {
        $last = Entry::withTrashed()->latest('id')->value('entry_number');

        if (! $last) {
            return 'ENG-00001';
        }

        $number = (int) substr($last, 4) + 1;

        return 'ENG-' . str_pad($number, 5, '0', STR_PAD_LEFT);
    }
}
