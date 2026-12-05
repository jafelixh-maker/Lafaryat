<?php

namespace App\Http\Controllers;

use App\Http\Requests\Laboratory\StoreLaboratoryRequest;
use App\Http\Requests\Laboratory\UpdateLaboratoryRequest;
use App\Models\Laboratory;
use App\Services\LaboratoryService;
use Illuminate\Http\RedirectResponse;
use Inertia\Inertia;
use Inertia\Response;

class LaboratoryController extends Controller
{
    public function __construct(private readonly LaboratoryService $service) {}

    public function index(): Response
    {
        $this->authorize('laboratories.view');

        $laboratories = Laboratory::withCount('products')
            ->orderBy('name')
            ->paginate(50)
            ->withQueryString();

        return Inertia::render('Laboratories/index', [
            'laboratories' => $laboratories,
        ]);
    }

    public function store(StoreLaboratoryRequest $request): RedirectResponse
    {
        $this->service->create($request->validated());

        return back()->with('success', 'Laboratorio/Proveedor creado correctamente.');
    }

    public function update(UpdateLaboratoryRequest $request, Laboratory $laboratory): RedirectResponse
    {
        $this->service->update($laboratory, $request->validated());

        return back()->with('success', 'Laboratorio/Proveedor actualizado correctamente.');
    }

    public function destroy(Laboratory $laboratory): RedirectResponse
    {
        $this->authorize('laboratories.delete');

        $this->service->delete($laboratory);

        return back()->with('success', 'Laboratorio/Proveedor eliminado correctamente.');
    }
}
