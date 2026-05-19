<?php

namespace App\Http\Requests\Entry;

use Illuminate\Foundation\Http\FormRequest;

class StoreEntryRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()->can('entries.create');
    }

    public function rules(): array
    {
        return [
            'laboratory_id' => ['required', 'exists:laboratories,id'],
            'invoice_number' => ['nullable', 'string', 'max:50'],
            'entry_date' => ['required', 'date'],
            'notes' => ['nullable', 'string', 'max:500'],

            // Array de detalles — al menos 1 ítem
            'details' => ['required', 'array', 'min:1'],
            'details.*.product_id' => ['required', 'exists:products,id'],

            // Si viene batch_id usa el lote existente, si no, se crean los campos del lote nuevo
            'details.*.batch_id' => ['nullable', 'exists:batches,id'],
            'details.*.batch_number' => ['required_without:details.*.batch_id', 'nullable', 'string', 'max:100'],
            'details.*.expiration_date' => ['required_without:details.*.batch_id', 'nullable', 'date', 'after:today'],
            'details.*.manufacturing_date' => ['nullable', 'date', 'before_or_equal:details.*.expiration_date'],

            'details.*.quantity' => ['required', 'integer', 'min:1'],
            'details.*.unit_price' => ['required', 'numeric', 'min:0'],
        ];
    }

    public function messages(): array
    {
        return [
            'laboratory_id.required' => 'El laboratorio/proveedor es obligatorio.',
            'laboratory_id.exists' => 'El laboratorio seleccionado no existe.',
            'entry_date.required' => 'La fecha de ingreso es obligatoria.',
            'details.required' => 'Debe agregar al menos un producto.',
            'details.min' => 'Debe agregar al menos un producto.',
            'details.*.product_id.required' => 'El producto es obligatorio en cada fila.',
            'details.*.product_id.exists' => 'Uno de los productos seleccionados no existe.',
            'details.*.batch_number.required_without' => 'El número de lote es obligatorio si no selecciona un lote existente.',
            'details.*.expiration_date.required_without' => 'La fecha de vencimiento es obligatoria para lotes nuevos.',
            'details.*.expiration_date.after' => 'La fecha de vencimiento debe ser posterior a hoy.',
            'details.*.quantity.required' => 'La cantidad es obligatoria.',
            'details.*.quantity.min' => 'La cantidad debe ser al menos 1.',
            'details.*.unit_price.required' => 'El precio unitario es obligatorio.',
        ];
    }
}
