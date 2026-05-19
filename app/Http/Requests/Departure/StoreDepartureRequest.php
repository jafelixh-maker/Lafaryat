<?php

namespace App\Http\Requests\Departure;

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
            'customer_document' => ['nullable', 'string', 'max:20'],
            'customer_name' => ['nullable', 'string', 'max:150'],
            'customer_document_type' => [
                'nullable',
                Rule::in(['dni', 'ruc', 'ce', 'passport', 'other']),
            ],
            'departure_type' => [
                'required',
                Rule::in(['sale', 'transfer', 'loss', 'expired']),
            ],
            'departure_date' => ['required', 'date'],
            'notes' => ['nullable', 'string', 'max:500'],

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
            'departure_type.required' => 'El tipo de salida es obligatorio.',
            'departure_type.in' => 'El tipo de salida no es válido.',
            'departure_date.required' => 'La fecha de salida es obligatoria.',
            'customer_document_type.in' => 'El tipo de documento no es válido.',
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
     * Si el tipo es 'sale', el documento del cliente es obligatorio.
     */
    public function withValidator($validator): void
    {
        $validator->sometimes(
            'customer_document',
            'required',
            fn ($input) => $input->departure_type === 'sale'
        );

        $validator->sometimes(
            'customer_document_type',
            'required',
            fn ($input) => $input->departure_type === 'sale'
        );
    }
}
