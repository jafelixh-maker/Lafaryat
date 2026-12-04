<?php

namespace App\Http\Controllers;

use App\Services\InventoryImportService;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

/**
 * Toma de inventario desde Excel: primero se previsualiza (no guarda nada)
 * y luego se aplica volviendo a enviar el mismo archivo.
 */
class InventoryImportController extends Controller
{
    public function index(): Response
    {
        return Inertia::render('Inventory/import', ['report' => null]);
    }

    public function store(Request $request, InventoryImportService $service): Response
    {
        $request->validate([
            'file' => ['required', 'file', 'mimes:xlsx,xls', 'max:10240'],
            'apply' => ['boolean'],
        ], [
            'file.required' => 'Selecciona el Excel de inventario.',
            'file.mimes' => 'El archivo debe ser un Excel (.xlsx o .xls).',
            'file.max' => 'El archivo no puede pesar más de 10 MB.',
        ]);

        set_time_limit(300);

        $apply = $request->boolean('apply');
        $report = $service->run($request->file('file')->getRealPath(), $request->user(), ! $apply);

        if ($apply) {
            session()->flash('success', 'Inventario cargado: '.number_format($report['units']).' unidades en stock.');
        }

        return Inertia::render('Inventory/import', ['report' => $report]);
    }
}
