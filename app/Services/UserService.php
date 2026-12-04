<?php

namespace App\Services;

use App\Models\User;
use Illuminate\Support\Facades\Hash;

class UserService
{
    public function create(array $data): User
    {
        $user = User::create([
            'name' => $data['name'],
            'username' => $data['username'],
            'email' => $data['email'] ?? null,
            'password' => Hash::make($data['password']),
            'is_active' => ($data['role'] ?? null) === 'super_admin' ? true : ($data['is_active'] ?? true),
        ]);

        // Los usuarios los crea un administrador: se consideran verificados,
        // así pueden entrar aunque no haya un servicio de correo configurado.
        $user->forceFill(['email_verified_at' => now()])->save();

        $user->assignRole($data['role']);

        return $user;
    }

    public function update(User $user, array $data): User
    {
        $user->update([
            'name' => $data['name'],
            'username' => $data['username'],
            'email' => $data['email'] ?? null,
            // Nadie puede desactivarse a sí mismo y el super admin siempre está activo
            'is_active' => $user->id === auth()->id() || $user->isSuperAdmin() || ($data['role'] ?? null) === 'super_admin'
                ? true
                : ($data['is_active'] ?? $user->is_active),
            'access_expires_at' => null,
        ]);

        // Actualiza contraseña solo si se envió
        if (! empty($data['password'])) {
            $user->update(['password' => Hash::make($data['password'])]);
        }

        // Sincroniza el rol (solo uno a la vez). El super admin conserva siempre su perfil.
        if (! empty($data['role']) && ! $user->isSuperAdmin()) {
            $user->syncRoles([$data['role']]);
        }

        return $user->fresh('roles');
    }
}
