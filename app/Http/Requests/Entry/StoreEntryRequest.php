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
            'document_type'  => ['nullable', 'in:factura,guia,nota_credito'],
            'invoice_number' => ['nullable', 'string', 'max:50'],
            'entry_date'     => ['required', 'date'],
            'notes'          => ['nullable', 'string', 'max:500'],

            'auto_confirm'                     => ['nullable', 'boolean'],
            'details'                          => ['required', 'array', 'min:1'],
            'details.*.product_id'             => ['required', 'exists:products,id'],
            'details.*.batch_id'               => ['nullable', 'exists:batches,id'],
            'details.*.batch_number'           => ['required_without:details.*.batch_id', 'nullable', 'string', 'max:100'],
            'details.*.expiration_date'        => ['required_without:details.*.batch_id', 'nullable', 'date'],
            'details.*.manufacturing_date'     => ['nullable', 'date'],
            'details.*.quantity'               => ['required', 'integer', 'min:1'],
            'details.*.unit_price'             => ['nullable', 'numeric', 'min:0'],
        ];
    }

    public function messages(): array
    {
        return [
            'document_type.in'                             => 'El comprobante debe ser factura, guía o nota de crédito.',
            'entry_date.required'                          => 'La fecha de ingreso es obligatoria.',
            'details.required'                             => 'Debe agregar al menos un producto.',
            'details.min'                                  => 'Debe agregar al menos un producto.',
            'details.*.product_id.required'                => 'El producto es obligatorio.',
            'details.*.product_id.exists'                  => 'Uno de los productos no existe.',
            'details.*.batch_number.required_without'      => 'El número de lote es obligatorio.',
            'details.*.expiration_date.required_without'   => 'La fecha de vencimiento es obligatoria.',
            'details.*.quantity.required'                  => 'La cantidad es obligatoria.',
            'details.*.quantity.min'                       => 'La cantidad debe ser al menos 1.',
            'details.*.unit_price.required'                => 'El precio unitario es obligatorio.',
        ];
    }
}
