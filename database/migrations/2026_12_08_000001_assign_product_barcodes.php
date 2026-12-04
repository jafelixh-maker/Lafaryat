<?php

use App\Models\Product;
use App\Support\Barcode;
use Illuminate\Database\Migrations\Migration;

/**
 * Asigna un código de barras interno (EAN-13) a los productos que no tienen.
 */
return new class extends Migration
{
    public function up(): void
    {
        Product::withTrashed()
            ->where(fn ($q) => $q->whereNull('barcode')->orWhere('barcode', ''))
            ->orderBy('id')
            ->each(function (Product $product) {
                $product->barcode = Barcode::forProduct($product);
                $product->saveQuietly();
            });
    }

    public function down(): void
    {
        // Los códigos asignados se quedan: pueden estar ya impresos en las etiquetas
    }
};
