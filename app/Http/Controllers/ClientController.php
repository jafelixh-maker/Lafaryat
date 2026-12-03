<?php

namespace App\Http\Controllers;

use App\Models\Client;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

class ClientController extends Controller
{
    public function index(Request $request): Response
    {
        $this->authorize('clients.view');

        $clients = Client::query()
            ->when($request->search, fn ($query, $search) => $query->where(function ($inner) use ($search) {
                $inner->where('name', 'like', "%{$search}%")
                    ->orWhere('document', 'like', "%{$search}%")
                    ->orWhere('province', 'like', "%{$search}%");
            }))
            ->orderBy('name')
            ->paginate(15)
            ->withQueryString();

        return Inertia::render('Clients/index', [
            'clients' => $clients,
            'filters' => $request->only('search'),
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $this->authorize('clients.create');
        Client::create($this->validated($request));

        return back()->with('success', 'Cliente creado correctamente.');
    }

    public function update(Request $request, Client $client): RedirectResponse
    {
        $this->authorize('clients.edit');
        $client->update($this->validated($request, $client));

        return back()->with('success', 'Cliente actualizado correctamente.');
    }

    public function destroy(Client $client): RedirectResponse
    {
        $this->authorize('clients.delete');
        $client->delete();

        return back()->with('success', 'Cliente eliminado correctamente.');
    }

    private function validated(Request $request, ?Client $client = null): array
    {
        return $request->validate([
            'name' => ['required', 'string', 'max:150', Rule::unique('clients', 'name')->ignore($client?->id)],
            'document' => ['nullable', 'string', 'max:11', Rule::unique('clients', 'document')->ignore($client?->id)],
            'phone' => ['nullable', 'string', 'max:20'],
            'email' => ['nullable', 'email', 'max:100'],
            'address' => ['nullable', 'string', 'max:255'],
            'province' => ['nullable', 'string', 'max:80'],
            'is_active' => ['boolean'],
        ]);
    }
}
