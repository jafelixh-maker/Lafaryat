<?php

namespace App\Http\Requests\User;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Rules\Password;

class UpdateUserRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()->can('users.edit');
    }

    public function rules(): array
    {
        $userId = $this->route('user')->id;

        return [
            'name' => ['required', 'string', 'max:100'],
            'username' => [
                'required',
                'string',
                'min:3',
                'max:50',
                'regex:/^[a-z0-9._-]+$/',
                Rule::unique('users', 'username')->ignore($userId),
            ],
            'email' => [
                'nullable',
                'email',
                'max:100',
                Rule::unique('users', 'email')->ignore($userId),
            ],
            // Contraseña opcional en edición
            'password' => ['nullable', Password::min(8)->letters()->numbers()],
            'role' => ['required', Rule::in($this->getAllowedRoles())],
            'is_active' => ['boolean'],
            'access_expires_at' => ['nullable', 'date'],
        ];
    }

    protected function prepareForValidation(): void
    {
        $this->merge([
            'username' => mb_strtolower(trim((string) $this->input('username'))),
            'email' => $this->filled('email') ? trim((string) $this->input('email')) : null,
            'access_expires_at' => $this->filled('access_expires_at') ? $this->input('access_expires_at') : null,
        ]);
    }

    public function messages(): array
    {
        return [
            'name.required' => 'El nombre es obligatorio.',
            'username.required' => 'El usuario es obligatorio.',
            'username.min' => 'El usuario debe tener al menos 3 caracteres.',
            'username.regex' => 'El usuario solo puede tener letras minúsculas, números, punto, guion y guion bajo (sin espacios).',
            'username.unique' => 'Ya existe un usuario con ese nombre de usuario.',
            'email.email' => 'El formato del correo no es válido.',
            'email.unique' => 'Ya existe un usuario con ese correo.',
            'role.required' => 'El rol es obligatorio.',
            'role.in' => 'El rol seleccionado no es válido.',
        ];
    }

    private function getAllowedRoles(): array
    {
        $query = \Spatie\Permission\Models\Role::query();

        if (! $this->user()->isSuperAdmin()) {
            $query->where('name', '!=', 'super_admin');
        }

        return $query->pluck('name')->all();
    }
}
