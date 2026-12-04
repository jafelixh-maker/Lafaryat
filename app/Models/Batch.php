<?php

namespace App\Models;

use Carbon\Carbon;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\SoftDeletes;

class Batch extends Model
{
    use HasFactory, SoftDeletes;

    protected $fillable = [
        'product_id',
        'batch_number',
        'manufacturing_date',
        'expiration_date',
        'initial_quantity',
        'current_quantity',
        'status',
    ];

    protected $casts = [
        'manufacturing_date' => 'date',
        'expiration_date' => 'date',
        'initial_quantity' => 'integer',
        'current_quantity' => 'integer',
    ];

    // ─── Relaciones ───────────────────────────────────────────────

    public function product(): BelongsTo
    {
        return $this->belongsTo(Product::class);
    }

    public function entryDetails(): HasMany
    {
        return $this->hasMany(EntryDetail::class);
    }

    public function exitDetails(): HasMany
    {
        return $this->hasMany(DepartureDetail::class);
    }

    public function stockMovements(): HasMany
    {
        return $this->hasMany(StockMovement::class);
    }

    // ─── Scopes ───────────────────────────────────────────────────

    public function scopeActive($query)
    {
        return $query->where('status', 'active');
    }

    public function scopeAvailable($query)
    {
        return $query->where('status', 'active')
            ->where('current_quantity', '>', 0);
    }

    /**
     * Lotes próximos a vencer en los siguientes N días
     */
    public function scopeExpiringWithin($query, int $days = 30)
    {
        return $query->where('status', 'active')
            ->whereDate('expiration_date', '>=', Carbon::today())
            ->whereDate('expiration_date', '<=', Carbon::today()->addDays($days));
    }

    /**
     * Lotes ya vencidos pero con status aún activo (para actualización)
     */
    public function scopeExpiredButActive($query)
    {
        return $query->where('status', 'active')
            ->whereNotNull('expiration_date')
            ->where('expiration_date', '<', Carbon::today());
    }

    // ─── Helpers ──────────────────────────────────────────────────

    public function isExpired(): bool
    {
        return $this->expiration_date !== null && $this->expiration_date->isPast();
    }

    public function isDepleted(): bool
    {
        return $this->current_quantity <= 0;
    }

    /**
     * Días restantes para el vencimiento (negativo si ya venció)
     */
    public function daysUntilExpiration(): int
    {
        return $this->expiration_date ? (int) Carbon::today()->diffInDays($this->expiration_date, false) : PHP_INT_MAX;
    }

    /**
     * Porcentaje de stock consumido
     */
    public function consumedPercentage(): float
    {
        if ($this->initial_quantity === 0) {
            return 0;
        }

        return round(
            (($this->initial_quantity - $this->current_quantity) / $this->initial_quantity) * 100,
            2
        );
    }
}
