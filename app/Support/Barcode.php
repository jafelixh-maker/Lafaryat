<?php

namespace App\Support;

use App\Models\Product;

/**
 * Códigos de barras internos EAN-13 (prefijos 20-29: uso interno, no chocan
 * con los códigos de fábrica). El código se arma con el código del producto:
 * 00450 → 2 0 0000000450 + dígito verificador = 2000000004507.
 */
class Barcode
{
    public static function forProduct(Product $product): string
    {
        $sku = (string) $product->sku;

        $base = ctype_digit($sku) && strlen($sku) <= 10
            ? '20'.str_pad($sku, 10, '0', STR_PAD_LEFT)
            : '29'.str_pad((string) $product->id, 10, '0', STR_PAD_LEFT);

        $code = $base.self::checkDigit($base);

        // Si ya lo usa otro producto (código ingresado a mano), se usa el id
        if (Product::withTrashed()->where('barcode', $code)->whereKeyNot($product->id)->exists()) {
            $base = '29'.str_pad((string) $product->id, 10, '0', STR_PAD_LEFT);
            $code = $base.self::checkDigit($base);
        }

        return $code;
    }

    public static function checkDigit(string $twelve): int
    {
        $sum = 0;
        foreach (str_split($twelve) as $i => $digit) {
            $sum += (int) $digit * ($i % 2 === 0 ? 1 : 3);
        }

        return (10 - $sum % 10) % 10;
    }
}
