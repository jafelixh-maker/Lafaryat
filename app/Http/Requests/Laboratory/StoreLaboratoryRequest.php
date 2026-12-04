<?php

namespace App\Http\Requests\Laboratory;

use Illuminate\Foundation\Http\FormRequest;

class StoreLaboratoryRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()->can('laboratories.create');
    }

    public function rules(): array
    {
        return [
            'name' => ['required', 'string', 'max:150', 'unique:laboratories,name'],
            'ruc' => ['required', 'digits:11', 'unique:laboratories,ruc'],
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
