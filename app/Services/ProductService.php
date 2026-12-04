<?php

namespace App\Services;

use App\Models\Product;
use Illuminate\Support\Str;

class ProductService
{
    public function create(array $data): Product
    {
        $data['slug'] = $this->generateUniqueSlug($data['name']);

        // El código se genera solo (mismo formato que los importados: 5 dígitos)
        if (empty($data['sku'])) {
            $data['sku'] = $this->nextCode();
        }

        // El precio de compra y el stock mínimo ya no se piden en el sistema
        $data['purchase_price'] = $data['purchase_price'] ?? 0;
        $data['min_stock'] = $data['min_stock'] ?? 0;

        return Product::create($data);
    }

    private function nextCode(): string
    {
        $max = Product::withTrashed()
            ->pluck('sku')
            ->filter(fn ($sku) => $sku !== null && ctype_digit((string) $sku))
            ->map(fn ($sku) => (int) $sku)
            ->max() ?? 0;

        do {
            $code = str_pad((string) ++$max, 5, '0', STR_PAD_LEFT);
        } while (Product::withTrashed()->where('sku', $code)->exists());

        return $code;
    }

    public function update(Product $product, array $data): Product
    {
        // Campos que ya no se muestran: si llegan vacíos se conserva lo guardado
        foreach (['sku', 'purchase_price', 'min_stock'] as $field) {
            if (array_key_exists($field, $data) && $data[$field] === null) {
                unset($data[$field]);
            }
        }

        // Regenera el slug solo si cambió el nombre
        if (isset($data['name']) && $data['name'] !== $product->name) {
            $data['slug'] = $this->generateUniqueSlug($data['name'], $product->id);
        }

        $product->update($data);

        return $product->fresh(['category', 'laboratory']);
    }

    public function delete(Product $product): void
    {
        if ($product->batches()->whereIn('status', ['active'])->where('current_quantity', '>', 0)->exists()) {
            throw new \App\Exceptions\BusinessRuleException('No se puede eliminar el producto porque tiene lotes con stock activo.');
        }

        $product->delete();
    }

    private function generateUniqueSlug(string $name, ?int $ignoreId = null): string
    {
        $slug = Str::slug($name);
        $original = $slug;
        $count = 1;

        while (
            Product::where('slug', $slug)
                ->when($ignoreId, fn ($q) => $q->where('id', '!=', $ignoreId))
                ->exists()
        ) {
            $slug = "{$original}-{$count}";
            $count++;
        }

        return $slug;
    }
}
