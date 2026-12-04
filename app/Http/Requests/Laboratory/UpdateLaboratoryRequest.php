<?php

namespace App\Http\Requests\Laboratory;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UpdateLaboratoryRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()->can('laboratories.edit');
    }

    public function rules(): array
    {
        $labId = $this->route('laboratory')->id;

        return [
            'name' => ['required', 'string', 'max:150', Rule::unique('laboratories', 'name')->ignore($labId)],
            'ruc' => ['required', 'digits:11', Rule::unique('laboratories', 'ruc')->ignore($labId)],
            'address' => ['nullable', 'string', 'max:255'],
            'phone' => ['required', 'string', 'max:20'],
            'email' => ['nullable', 'email', 'max:100'],
            'is_active' => ['boolean'],
        ];
    }

    public function messages(): array
    {
        return [
            'name.required' => 'El nombre del laboratorio/proveedor es obligatorio.',
            'name.unique' => 'Ya existe un laboratorio/proveedor con ese nombre.',
            'ruc.required' => 'El RUC es obligatorio.',
            'ruc.digits' => 'El RUC debe tener 11 dígitos.',
            'phone.required' => 'El teléfono es obligatorio.',
            'ruc.unique' => 'Ya existe un laboratorio/proveedor con ese RUC.',
            'email.email' => 'El correo electrónico no tiene un formato válido.',
        ];
    }
}
