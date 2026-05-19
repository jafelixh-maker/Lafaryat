<?php

namespace App\Http\Controllers;

use App\Http\Requests\Entry\StoreEntryRequest;
use App\Models\Entry;
use App\Models\Laboratory;
use App\Services\EntryService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class EntryController extends Controller
{
    public function __construct(private readonly EntryService $service) {}

    public function index(Request $request): Response
    {
        $this->authorize('entries.view');

        $entries = Entry::with(['laboratory', 'user'])
            ->withCount('details')
            ->when($request->search, fn ($q) => $q->where('entry_number', 'like', "%{$request->search}%")
                ->orWhere('invoice_number', 'like', "%{$request->search}%"))
            ->when($request->laboratory_id, fn ($q) => $q->where('laboratory_id', $request->laboratory_id))
            ->when($request->status, fn ($q) => $q->where('status', $request->status))
            ->when($request->date_from, fn ($q) => $q->whereDate('entry_date', '>=', $request->date_from))
            ->when($request->date_to, fn ($q) => $q->whereDate('entry_date', '<=', $request->date_to))
            ->latest('entry_date')
            ->paginate(15)
            ->withQueryString();

        return Inertia::render('Entries/index', [
            'entries' => $entries,
            'filters' => $request->only(['search', 'laboratory_id', 'status', 'date_from', 'date_to']),
            'laboratories' => Laboratory::active()->select('id', 'name')->orderBy('name')->get(),
        ]);
    }

    public function show(Entry $entry): Response
    {
        $this->authorize('entries.view');

        $entry->load([
            'laboratory',
            'user',
            'details.product.category',
            'details.batch',
        ]);

        return Inertia::render('Entries/Show', [
            'entry' => $entry,
        ]);
    }

    /**
     * Crea el ingreso completo con sus detalles y lotes en una sola operación.
     */
    public function store(StoreEntryRequest $request): RedirectResponse
    {
        $entry = $this->service->create($request->validated());

        return redirect()
            ->route('entries.show', $entry)
            ->with('success', "Ingreso {$entry->entry_number} creado correctamente.");
    }

    /**
     * Confirma el ingreso: actualiza stock de lotes y genera movimientos.
     */
    public function confirm(Entry $entry): RedirectResponse
    {
        $this->authorize('entries.confirm');

        $this->service->confirm($entry);

        return back()->with('success', "Ingreso {$entry->entry_number} confirmado. Stock actualizado.");
    }

    /**
     * Cancela el ingreso. Si estaba confirmado, revierte el stock.
     */
    public function cancel(Entry $entry): RedirectResponse
    {
        $this->authorize('entries.cancel');

        $this->service->cancel($entry);

        return back()->with('success', "Ingreso {$entry->entry_number} anulado.");
    }
}
