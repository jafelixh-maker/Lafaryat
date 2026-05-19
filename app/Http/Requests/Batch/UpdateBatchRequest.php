<?php

namespace App\Http\Requests\Batch;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UpdateBatchRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()->can('batches.edit');
    }

    public function rules(): array
    {
        $batch = $this->route('batch');

        return [
            'batch_number' => [
                'required',
                'string',
                'max:100',
                Rule::unique('batches')
                    ->where(fn ($q) => $q->where('product_id', $batch->product_id))
                    ->ignore($batch->id),
            ],
            'manufacturing_date' => ['nullable', 'date', 'before_or_equal:expiration_date'],
            'expiration_date' => ['required', 'date'],
            'status' => ['required', Rule::in(['active', 'expired', 'depleted', 'recalled'])],
        ];
    }

    public function messages(): array
    {
        return [
            'batch_number.required' => 'El número de lote es obligatorio.',
            'batch_number.unique' => 'Este producto ya tiene un lote con ese número.',
            'expiration_date.required' => 'La fecha de vencimiento es obligatoria.',
            'status.required' => 'El estado del lote es obligatorio.',
            'status.in' => 'El estado seleccionado no es válido.',
        ];
    }
}
