<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\MorphMany;

class DepartureDetail extends Model
{
    use HasFactory;

    protected $fillable = [
        'departure_id',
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

    public function departure(): BelongsTo
    {
        return $this->belongsTo(Departure::class);
    }

    public function product(): BelongsTo
    {
        return $this->belongsTo(Product::class);
    }

    public function batch(): BelongsTo
    {
        return $this->belongsTo(Batch::class);
    }

    public function stockMovements(): MorphMany
    {
        return $this->morphMany(StockMovement::class, 'moveable');
    }

    // ─── Boot ─────────────────────────────────────────────────────

    protected static function boot(): void
    {
        parent::boot();

        static::saving(function (DepartureDetail $detail) {
            $detail->subtotal = $detail->quantity * $detail->unit_price;
        });
    }
}
