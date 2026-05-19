<?php

namespace App\Http\Controllers;

use App\Http\Requests\Category\StoreCategoryRequest;
use App\Http\Requests\Category\UpdateCategoryRequest;
use App\Models\Category;
use App\Services\CategoryService;
use Illuminate\Http\RedirectResponse;
use Inertia\Inertia;
use Inertia\Response;

class CategoryController extends Controller
{
    public function __construct(private readonly CategoryService $service) {}

    public function index(): Response
    {
        $this->authorize('categories.view');

        $categories = Category::with('parent')
            ->withCount('children', 'products')
            ->latest()
            ->paginate(15)
            ->withQueryString();

        return Inertia::render('Categories/index', [
            'categories' => $categories,
            // Para el selector de categoría padre en el modal
            'parentOptions' => Category::active()->root()->select('id', 'name')->get(),
        ]);
    }

    public function store(StoreCategoryRequest $request): RedirectResponse
    {
        $this->service->create($request->validated());

        return back()->with('success', 'Categoría creada correctamente.');
    }

    public function update(UpdateCategoryRequest $request, Category $category): RedirectResponse
    {
        $this->service->update($category, $request->validated());

        return back()->with('success', 'Categoría actualizada correctamente.');
    }

    public function destroy(Category $category): RedirectResponse
    {
        $this->authorize('categories.delete');

        $this->service->delete($category);

        return back()->with('success', 'Categoría eliminada correctamente.');
    }
}
