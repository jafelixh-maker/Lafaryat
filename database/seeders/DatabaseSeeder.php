<?php

namespace Database\Seeders;

use App\Models\User;
use Illuminate\Database\Seeder;

class DatabaseSeeder extends Seeder
{
    /**
     * Seed the application's database.
     *
     * En producción solo se crean roles, permisos y el super admin.
     * Los datos de demostración (tesis) y el usuario de prueba solo
     * se cargan en los entornos local y testing.
     */
    public function run(): void
    {
        $this->call([
            RolesAndPermissionsSeeder::class,
            SuperAdminSeeder::class,
        ]);

        if (! app()->environment(['local', 'testing'])) {
            return;
        }

        $this->call([
            ThesisCatalogSeeder::class,
            ProductClassificationSeeder::class,
            ThesisTransactionsSeeder::class,
        ]);

        User::firstOrCreate(
            ['username' => 'test'],
            ['name' => 'Test User', 'email' => 'test@example.com', 'password' => bcrypt('password')],
        );
    }
}
