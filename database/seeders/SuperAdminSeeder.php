<?php

namespace Database\Seeders;

use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;

class SuperAdminSeeder extends Seeder
{
    public function run(): void
    {
        $config = config('app.super_admin');
        $username = Str::lower($config['username']);

        $existing = User::where('username', $username)->first();

        if ($existing) {
            // Nunca se sobrescribe la contraseña de un super admin existente.
            $existing->assignRole('super_admin');
            $this->command?->info("Super Admin ya existe: usuario {$username} (contraseña sin cambios)");

            return;
        }

        $password = $config['password'];
        $generated = blank($password);

        if ($generated) {
            $password = Str::password(16);
        }

        $superAdmin = User::create([
            'name' => $config['name'],
            'username' => $username,
            'email' => $config['email'] ?: null,
            'password' => Hash::make($password),
        ]);

        $superAdmin->forceFill(['email_verified_at' => now()])->save();
        $superAdmin->assignRole('super_admin');

        if ($generated) {
            $this->command?->warn("Super Admin creado: usuario {$username}");
            $this->command?->warn("Contraseña generada (guárdala ahora, no se volverá a mostrar): {$password}");
        } else {
            $this->command?->info("Super Admin creado: usuario {$username} (contraseña tomada de SUPER_ADMIN_PASSWORD)");
        }
    }
}
