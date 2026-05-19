<?php

namespace App\Http\Requests\Batch;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StoreBatchRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()->can('batches.create');
    }

    public function rules(): array
    {
        return [
            'product_id' => ['required', 'exists:products,id'],
            'batch_number' => [
                'required',
                'string',
                'max:100',
                // Único por producto
                Rule::unique('batches')->where(fn ($q) => $q->where('product_id', $this->product_id)),
            ],
            'manufacturing_date' => ['nullable', 'date', 'before_or_equal:expiration_date'],
            'expiration_date' => ['required', 'date', 'after:today'],
            'initial_quantity' => ['required', 'integer', 'min:1'],
        ];
    }

    public function messages(): array
    {
        return [
            'product_id.required' => 'El producto es obligatorio.',
            'product_id.exists' => 'El producto seleccionado no existe.',
            'batch_number.required' => 'El número de lote es obligatorio.',
            'batch_number.unique' => 'Este producto ya tiene un lote con ese número.',
            'expiration_date.required' => 'La fecha de vencimiento es obligatoria.',
            'expiration_date.after' => 'La fecha de vencimiento debe ser posterior a hoy.',
            'manufacturing_date.before_or_equal' => 'La fecha de fabricación debe ser anterior o igual a la fecha de vencimiento.',
            'initial_quantity.required' => 'La cantidad inicial es obligatoria.',
            'initial_quantity.min' => 'La cantidad inicial debe ser al menos 1.',
        ];
    }
}
