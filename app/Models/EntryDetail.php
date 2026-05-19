<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\MorphMany;

class EntryDetail extends Model
{
    use HasFactory;

    protected $fillable = [
        'entry_id',
        'product_id',
        'batch_id',
        'quantity',
        'unit_price',
        'subtotal',
    ];

    protected $casts = [
        'quantity' => 'integer',
        'unit_price' => 'decimal:2',
        'subtotal' => 'decimal:2',
    ];

    // ─── Relaciones ───────────────────────────────────────────────

    public function entry(): BelongsTo
    {
        return $this->belongsTo(Entry::class);
    }

    public function product(): BelongsTo
    {
        return $this->belongsTo(Product::class);
    }

    public function batch(): BelongsTo
    {
        return $this->belongsTo(Batch::class);
    }

    /**
     * Movimientos de stock generados por este detalle
     */
    public function stockMovements(): MorphMany
    {
        return $this->morphMany(StockMovement::class, 'moveable');
    }

    // ─── Boot ─────────────────────────────────────────────────────

    protected static function boot(): void
    {
        parent::boot();

        // Auto-calcula subtotal antes de guardar
        static::saving(function (EntryDetail $detail) {
            $detail->subtotal = $detail->quantity * $detail->unit_price;
        });
    }
}
