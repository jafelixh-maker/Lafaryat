<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\SoftDeletes;

class Departure extends Model
{
    use HasFactory, SoftDeletes;

    protected $fillable = [
        'user_id',
        'departure_number',
        'customer_document',
        'customer_name',
        'customer_document_type',
        'departure_type',
        'departure_date',
        'total_amount',
        'status',
        'notes',
    ];

    protected $casts = [
        'departure_date' => 'date',
        'total_amount' => 'decimal:2',
    ];

    // ─── Relaciones ───────────────────────────────────────────────

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function details(): HasMany
    {
        return $this->hasMany(DepartureDetail::class);
    }

    // ─── Scopes ───────────────────────────────────────────────────

    public function scopeConfirmed($query)
    {
        return $query->where('status', 'confirmed');
    }

    public function scopeDraft($query)
    {
        return $query->where('status', 'draft');
    }

    public function scopeSales($query)
    {
        return $query->where('departure_type', 'sale');
    }

    // ─── Helpers ──────────────────────────────────────────────────

    public function isDraft(): bool
    {
        return $this->status === 'draft';
    }

    public function isConfirmed(): bool
    {
        return $this->status === 'confirmed';
    }

    public function isCancelled(): bool
    {
        return $this->status === 'cancelled';
    }

    public function isSale(): bool
    {
        return $this->departure_type === 'sale';
    }

    public function recalculateTotal(): void
    {
        $this->total_amount = $this->details()->sum('subtotal');
        $this->saveQuietly();
    }
}
