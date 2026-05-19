<?php

namespace App\Services;

use App\Models\Product;
use Illuminate\Support\Str;

class ProductService
{
    public function create(array $data): Product
    {
        $data['slug'] = $this->generateUniqueSlug($data['name']);

        return Product::create($data);
    }

    public function update(Product $product, array $data): Product
    {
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
            throw new \Exception('No se puede eliminar el producto porque tiene lotes con stock activo.');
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
