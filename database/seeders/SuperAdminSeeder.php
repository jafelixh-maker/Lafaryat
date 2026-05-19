<?php

namespace Database\Seeders;

use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

class SuperAdminSeeder extends Seeder
{
    public function run(): void
    {
        $superAdmin = User::firstOrCreate(
            ['email' => 'superadmin@drogueria.com'],
            [
                'name' => 'Super Admin',
                'email' => 'superadmin@drogueria.com',
                'password' => Hash::make('password'), // ⚠️ Cambiar en producción
                'email_verified_at' => now(),
            ]
        );

        $superAdmin->assignRole('super_admin');

        $this->command->info('✅ Super Admin creado: superadmin@drogueria.com / password');
    }
}
