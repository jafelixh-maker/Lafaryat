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
            ->when($request->search, fn($q) => $q
                ->where('entry_number', 'like', "%{$request->search}%")
                ->orWhere('invoice_number', 'like', "%{$request->search}%"))
            ->when($request->laboratory_id, fn($q) => $q->where('laboratory_id', $request->laboratory_id))
            ->when($request->status, fn($q) => $q->where('status', $request->status))
            ->when($request->date_from, fn($q) => $q->whereDate('entry_date', '>=', $request->date_from))
            ->when($request->date_to, fn($q) => $q->whereDate('entry_date', '<=', $request->date_to))
            ->latest('entry_date')
            ->paginate(15)
            ->withQueryString();

        return Inertia::render('Entries/index', [
            'entries'      => $entries,
            'filters'      => $request->only(['search', 'laboratory_id', 'status', 'date_from', 'date_to']),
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

        return Inertia::render('Entries/show', [
            'entry' => $entry,
        ]);
    }

    public function store(StoreEntryRequest $request): RedirectResponse
    {
        $confirm = $request->boolean('auto_confirm') && $request->user()->can('entries.confirm');

        $entry = \Illuminate\Support\Facades\DB::transaction(function () use ($request, $confirm) {
            $entry = $this->service->create($request->validated());

            if ($confirm) {
                $this->service->confirm($entry);
            }

            return $entry;
        });

        return redirect()
            ->route('entries.show', $entry->id)
            ->with('success', $confirm
                ? "Ingreso {$entry->entry_number} registrado. Stock actualizado."
                : "Ingreso {$entry->entry_number} guardado como borrador. Confírmalo para sumar el stock.");
    }

    public function confirm(Entry $entry): RedirectResponse
    {
        $this->authorize('entries.confirm');

        $this->service->confirm($entry);

        return back()->with('success', "Ingreso {$entry->entry_number} confirmado. Stock actualizado.");
    }

    public function cancel(Entry $entry): RedirectResponse
    {
        $this->authorize('entries.cancel');

        $this->service->cancel($entry);

        return back()->with('success', "Ingreso {$entry->entry_number} anulado.");
    }
}
