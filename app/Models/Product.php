<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\SoftDeletes;
use Illuminate\Support\Str;

class Product extends Model
{
    use HasFactory, SoftDeletes;

    protected $fillable = [
        'category_id',
        'laboratory_id',
        'name',
        'slug',
        'sku',
        'barcode',
        'purchase_price',
        'sale_price',
        'min_stock',
        'current_stock',
        'description',
        'is_active',
    ];

    protected $casts = [
        'purchase_price' => 'decimal:2',
        'sale_price' => 'decimal:2',
        'min_stock' => 'integer',
        'current_stock' => 'integer',
        'is_active' => 'boolean',
    ];

    // ─── Boot ─────────────────────────────────────────────────────

    protected static function boot(): void
    {
        parent::boot();

        // Auto-genera el slug desde el nombre al crear
        static::creating(function (Product $product) {
            if (empty($product->slug)) {
                $product->slug = Str::slug($product->name);
            }
        });

        // Todo producto queda con código de barras (si no trae uno de fábrica)
        static::created(function (Product $product) {
            if (blank($product->barcode)) {
                $product->barcode = \App\Support\Barcode::forProduct($product);
                $product->saveQuietly();
            }
        });
    }

    // ─── Relaciones ───────────────────────────────────────────────

    public function category(): BelongsTo
    {
        return $this->belongsTo(Category::class);
    }

    public function laboratory(): BelongsTo
    {
        return $this->belongsTo(Laboratory::class);
    }

    public function batches(): HasMany
    {
        return $this->hasMany(Batch::class);
    }

    /**
     * Solo lotes activos con stock disponible
     */
    public function activeBatches(): HasMany
    {
        return $this->hasMany(Batch::class)
            ->where('status', 'active')
            ->where('current_quantity', '>', 0)
            ->orderByRaw('expiration_date IS NULL, expiration_date'); // FEFO; los lotes sin fecha van al final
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
        return $query->where('is_active', true);
    }

    /**
     * Productos con stock por debajo del mínimo
     */
    public function scopeLowStock($query)
    {
        return $query->whereColumn('current_stock', '<=', 'min_stock')
            ->where('min_stock', '>', 0);
    }

    /**
     * Búsqueda por nombre, SKU o código de barras
     */
    public function scopeSearch($query, string $term)
    {
        return $query->where(function ($q) use ($term) {
            $q->where('name', 'like', "%{$term}%")
                ->orWhere('sku', 'like', "%{$term}%")
                ->orWhere('barcode', 'like', "%{$term}%");
        });
    }

    // ─── Helpers ──────────────────────────────────────────────────

    /**
     * Indica si el producto tiene stock bajo
     */
    public function isLowStock(): bool
    {
        return $this->min_stock > 0 && $this->current_stock <= $this->min_stock;
    }

    /**
     * Indica si el producto está sin stock
     */
    public function isOutOfStock(): bool
    {
        return $this->current_stock <= 0;
    }

    /**
     * Recalcula y actualiza el stock actual sumando todos los lotes activos
     * Se llama desde los Services después de cada movimiento
     */
    public function recalculateStock(): void
    {
        $this->current_stock = $this->batches()
            ->where('status', 'active')
            ->sum('current_quantity');

        $this->saveQuietly(); // sin disparar eventos
    }
}
