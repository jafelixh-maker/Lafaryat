<?php

namespace App\Services;

use App\Exceptions\BusinessRuleException;
use App\Models\Category;

class CategoryService
{
    public function create(array $data): Category
    {
        return Category::create($data);
    }

    public function update(Category $category, array $data): Category
    {
        // Evitar que una categoría sea su propio padre
        if (isset($data['parent_id']) && $data['parent_id'] === $category->id) {
            unset($data['parent_id']);
        }

        $category->update($data);

        return $category->fresh();
    }

    public function delete(Category $category): void
    {
        // Con productos no se puede eliminar: se avisa cuántos tiene
        $products = $category->products()->count();

        if ($products > 0) {
            throw new BusinessRuleException(
                "No se puede eliminar \"{$category->name}\": tiene {$products} producto(s). Cámbialos de categoría o desactívala."
            );
        }

        if ($category->children()->exists()) {
            throw new BusinessRuleException(
                "No se puede eliminar \"{$category->name}\": tiene subcategorías. Elimínalas o muévelas primero."
            );
        }

        $category->delete();
    }
}
