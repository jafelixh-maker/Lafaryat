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
            ->when($request->search, fn($q) => $q->where(fn($q) => $q
                ->where('departure_number', 'like', "%{$request->search}%")
                ->orWhere('customer_name', 'like', "%{$request->search}%")
                ->orWhere('customer_document', 'like', "%{$request->search}%")))
            ->when($request->status, fn($q) => $q->where('status', $request->status))
            ->when($request->date_from, fn($q) => $q->whereDate('departure_date', '>=', $request->date_from))
            ->when($request->date_to, fn($q) => $q->whereDate('departure_date', '<=', $request->date_to))
            ->latest('departure_date')
            ->paginate(15)
            ->withQueryString();

        return Inertia::render('Departures/index', [
            'departures' => $departures,
            'filters' => $request->only(['search', 'status', 'date_from', 'date_to']),
            'openOrders' => $request->user()->can('order_processing.view') ? \App\Models\Order::open()->count() : null,
        ]);
    }

    public function show(Departure $departure): Response
    {
        $this->authorize('departures.view');

        $departure->load([
            'user',
            'details.product.category',
            'details.batch',
        ]);

        return Inertia::render('Departures/show', [
            'departure' => $departure,
        ]);
    }

    /**
     * Crea la salida con todos los ítems del carrito.
     * Llega como un array de detalles (producto + lote + cantidad).
     */
    public function store(StoreDepartureRequest $request): RedirectResponse
    {
        $confirm = $request->boolean('auto_confirm') && $request->user()->can('departures.confirm');

        // Si la confirmación falla (p. ej. falta stock) no queda una salida a medias
        $departure = \Illuminate\Support\Facades\DB::transaction(function () use ($request, $confirm) {
            $departure = $this->service->create($request->departureData());

            if ($confirm) {
                $this->service->confirm($departure);
            }

            return $departure;
        });

        return redirect()
            ->route('departures.show', $departure->id)
            ->with('success', $confirm
                ? "Salida {$departure->departure_number} registrada. Stock descontado."
                : "Salida {$departure->departure_number} guardada como borrador. Confírmala para descontar el stock.");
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
