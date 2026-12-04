<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

/**
 * Pedido de un representante de ventas.
 */
class Order extends Model
{
    /** Estados en los que el pedido todavía separa stock */
    public const OPEN = ['pending', 'taken'];

    protected $fillable = [
        'order_number',
        'client_id',
        'user_id',
        'status',
        'notes',
        'taken_by',
        'taken_at',
        'processed_at',
        'warehouse_notes',
        'departure_id',
    ];

    protected $casts = [
        'taken_at' => 'datetime',
        'processed_at' => 'datetime',
    ];

    public function client(): BelongsTo
    {
        return $this->belongsTo(Client::class);
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function taker(): BelongsTo
    {
        return $this->belongsTo(User::class, 'taken_by');
    }

    public function departure(): BelongsTo
    {
        return $this->belongsTo(Departure::class);
    }

    public function items(): HasMany
    {
        return $this->hasMany(OrderItem::class);
    }

    public function scopeOpen($query)
    {
        return $query->whereIn('status', self::OPEN);
    }

    public function isPending(): bool
    {
        return $this->status === 'pending';
    }

    public function isTaken(): bool
    {
        return $this->status === 'taken';
    }
}
