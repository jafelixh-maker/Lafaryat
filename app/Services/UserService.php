<?php

namespace App\Services;

use App\Models\User;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;

class UserService
{
    public function create(array $data): User
    {
        $user = User::create([
            'name' => $data['name'],
            'username' => $data['username'],
            'email' => $data['email'] ?? null,
            'password' => Hash::make($data['password']),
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
        ]);

        // Actualiza contraseña solo si se envió
        if (! empty($data['password'])) {
            $user->update(['password' => Hash::make($data['password'])]);
        }

        // Sincroniza el rol (solo uno a la vez)
        if (! empty($data['role'])) {
            $user->syncRoles([$data['role']]);
        }

        return $user->fresh('roles');
    }

    public function delete(User $user): void
    {
        // No se puede eliminar al propio usuario autenticado
        if ($user->id === auth()->id) {
            throw new \Exception('No puedes eliminar tu propia cuenta.');
        }

        // No se puede eliminar al super_admin
        if ($user->isSuperAdmin()) {
            throw new \Exception('No se puede eliminar al Super Admin.');
        }

        $user->delete();
    }

    /**
     * Genera una contraseña temporal y la asigna al usuario.
     * Retorna la contraseña en texto plano para mostrarla al admin.
     */
    public function resetPassword(User $user): string
    {
        $tempPassword = Str::random(10);

        $user->update(['password' => Hash::make($tempPassword)]);

        return $tempPassword;
    }
}
