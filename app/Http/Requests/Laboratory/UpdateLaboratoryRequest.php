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
            'ruc' => ['nullable', 'string', 'size:11', Rule::unique('laboratories', 'ruc')->ignore($labId)],
            'address' => ['nullable', 'string', 'max:255'],
            'phone' => ['nullable', 'string', 'max:20'],
            'email' => ['nullable', 'email', 'max:100'],
            'contact_name' => ['nullable', 'string', 'max:100'],
            'is_active' => ['boolean'],
        ];
    }

    public function messages(): array
    {
        return [
            'name.required' => 'El nombre del laboratorio/proveedor es obligatorio.',
            'name.unique' => 'Ya existe un laboratorio/proveedor con ese nombre.',
            'ruc.size' => 'El RUC debe tener exactamente 11 dígitos.',
            'ruc.unique' => 'Ya existe un laboratorio/proveedor con ese RUC.',
            'email.email' => 'El correo electrónico no tiene un formato válido.',
        ];
    }
}
