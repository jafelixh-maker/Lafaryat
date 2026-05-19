<?php

namespace App\Http\Controllers;

use App\Http\Requests\Departure\StoreDepartureRequest;
use App\Models\Departure;
use App\Services\DepartureService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class DepartureController extends Controller
{
    public function __construct(private readonly DepartureService $service) {}

    public function index(Request $request): Response
    {
        $this->authorize('departures.view');

        $departures = Departure::with(['user'])
            ->withCount('details')
            ->when($request->search, fn ($q) => $q
                ->where('departure_number', 'like', "%{$request->search}%")
                ->orWhere('customer_name', 'like', "%{$request->search}%")
                ->orWhere('customer_document', 'like', "%{$request->search}%"))
            ->when($request->departure_type, fn ($q) => $q->where('departure_type', $request->departure_type))
            ->when($request->status, fn ($q) => $q->where('status', $request->status))
            ->when($request->date_from, fn ($q) => $q->whereDate('departure_date', '>=', $request->date_from))
            ->when($request->date_to, fn ($q) => $q->whereDate('departure_date', '<=', $request->date_to))
            ->latest('departure_date')
            ->paginate(15)
            ->withQueryString();

        return Inertia::render('Departures/index', [
            'departures' => $departures,
            'filters' => $request->only(['search', 'departure_type', 'status', 'date_from', 'date_to']),
        ]);
    }

    public function show(Departure $departure): Response
    {
        $this->authorize('departures.view');

        $departure->load([
            'user',
            'details.product.laboratory',
            'details.batch',
        ]);

        return Inertia::render('Departures/Show', [
            'departure' => $departure,
        ]);
    }

    /**
     * Crea la salida con todos los ítems del carrito.
     * Llega como un array de detalles (producto + lote + cantidad).
     */
    public function store(StoreDepartureRequest $request): RedirectResponse
    {
        $departure = $this->service->create($request->validated());

        return redirect()
            ->route('departures.show', $departure)
            ->with('success', "Salida {$departure->departure_number} creada correctamente.");
    }

    /**
     * Confirma la salida: descuenta stock de lotes y genera movimientos.
     */
    public function confirm(Departure $departure): RedirectResponse
    {
        $this->authorize('departures.confirm');

        $this->service->confirm($departure);

        return back()->with('success', "Salida {$departure->departure_number} confirmada. Stock descontado.");
    }

    /**
     * Cancela la salida. Si estaba confirmada, revierte el stock.
     */
    public function cancel(Departure $departure): RedirectResponse
    {
        $this->authorize('departures.cancel');

        $this->service->cancel($departure);

        return back()->with('success', "Salida {$departure->departure_number} anulada.");
    }
}
