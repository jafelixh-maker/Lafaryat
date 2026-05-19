<?php

namespace App\Services;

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
        // Si tiene productos asignados, no se puede eliminar
        if ($category->products()->exists()) {
            throw new \Exception('No se puede eliminar la categoría porque tiene productos asignados.');
        }

        // Las subcategorías quedan como raíz por nullOnDelete()
        $category->delete();
    }
}
