<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\MorphTo;

class StockMovement extends Model
{
    use HasFactory;

    protected $fillable = [
        'product_id',
        'batch_id',
        'user_id',
        'moveable_id',
        'moveable_type',
        'type',
        'quantity',
        'stock_before',
        'stock_after',
        'reference',
        'notes',
        'moved_at',
    ];

    protected $casts = [
        'quantity' => 'integer',
        'stock_before' => 'integer',
        'stock_after' => 'integer',
        'moved_at' => 'datetime',
    ];

    // ─── Relaciones ───────────────────────────────────────────────

    public function product(): BelongsTo
    {
        return $this->belongsTo(Product::class);
    }

    public function batch(): BelongsTo
    {
        return $this->belongsTo(Batch::class);
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    /**
     * Origen del movimiento: EntryDetail o ExitDetail
     */
    public function moveable(): MorphTo
    {
        return $this->morphTo();
    }

    // ─── Scopes ───────────────────────────────────────────────────

    public function scopeEntries($query)
    {
        return $query->where('type', 'entry');
    }

    public function scopeExits($query)
    {
        return $query->whereIn('type', ['exit', 'transfer', 'loss', 'expired']);
    }

    public function scopeByProduct($query, int $productId)
    {
        return $query->where('product_id', $productId);
    }

    public function scopeByBatch($query, int $batchId)
    {
        return $query->where('batch_id', $batchId);
    }

    // ─── Helpers ──────────────────────────────────────────────────

    public function isEntry(): bool
    {
        return $this->quantity > 0;
    }

    public function isExit(): bool
    {
        return $this->quantity < 0;
    }

    /**
     * Etiqueta legible del tipo de movimiento
     */
    public function typeLabel(): string
    {
        return match ($this->type) {
            'entry' => 'Ingreso',
            'exit' => 'Salida / Venta',
            'transfer' => 'Transferencia',
            'loss' => 'Merma',
            'expired' => 'Baja por vencimiento',
            'adjustment' => 'Ajuste de inventario',
            default => $this->type,
        };
    }
}
