<?php

namespace App\Http\Requests\Departure;

use App\Models\Client;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StoreDepartureRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()->can('departures.create');
    }

    public function rules(): array
    {
        return [
            // La salida siempre es a un cliente registrado
            'client_id' => [
                'required',
                Rule::exists('clients', 'id')->whereNull('deleted_at'),
            ],
            'departure_date' => ['required', 'date'],
            'notes' => ['nullable', 'string', 'max:500'],
            'auto_confirm' => ['nullable', 'boolean'],

            // Array de detalles del carrito — al menos 1 ítem
            'details' => ['required', 'array', 'min:1'],
            'details.*.product_id' => ['required', 'exists:products,id'],
            'details.*.batch_id' => ['required', 'exists:batches,id'],
            'details.*.quantity' => ['required', 'integer', 'min:1'],
            'details.*.unit_price' => ['required', 'numeric', 'min:0'],
        ];
    }

    public function messages(): array
    {
        return [
            'client_id.required' => 'Selecciona el cliente de la salida.',
            'client_id.exists' => 'El cliente seleccionado no existe.',
            'departure_date.required' => 'La fecha de salida es obligatoria.',
            'details.required' => 'Debe agregar al menos un producto al carrito.',
            'details.min' => 'Debe agregar al menos un producto al carrito.',
            'details.*.product_id.required' => 'El producto es obligatorio en cada ítem.',
            'details.*.product_id.exists' => 'Uno de los productos no existe.',
            'details.*.batch_id.required' => 'El lote es obligatorio en cada ítem.',
            'details.*.batch_id.exists' => 'Uno de los lotes seleccionados no existe.',
            'details.*.quantity.required' => 'La cantidad es obligatoria.',
            'details.*.quantity.min' => 'La cantidad debe ser al menos 1.',
            'details.*.unit_price.required' => 'El precio unitario es obligatorio.',
        ];
    }

    /**
     * Datos para el servicio: el cliente registrado se copia en la salida
     * (nombre y RUC/DNI) y el tipo es siempre "salida".
     *
     * @return array<string, mixed>
     */
    public function departureData(): array
    {
        $data = $this->validated();
        $client = Client::findOrFail($data['client_id']);
        $document = trim((string) $client->document);

        return [
            ...$data,
            'customer_name' => $client->name,
            'customer_document' => $document !== '' ? $document : null,
            'customer_document_type' => match (strlen($document)) {
                11 => 'ruc',
                8 => 'dni',
                0 => null,
                default => 'other',
            },
            'departure_type' => 'sale',
        ];
    }
}
