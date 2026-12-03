<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use Spatie\Permission\Models\Permission;
use Spatie\Permission\Models\Role;
use Spatie\Permission\PermissionRegistrar;

class RolesAndPermissionsSeeder extends Seeder
{
    public function run(): void
    {
        // Limpia la caché de permisos antes de empezar
        app()[PermissionRegistrar::class]->forgetCachedPermissions();

        // ─── Permisos ─────────────────────────────────────────────

        $permissions = [
            // Usuarios
            'users.view',
            'users.create',
            'users.edit',
            'users.delete',

            // Categorías
            'categories.view',
            'categories.create',
            'categories.edit',
            'categories.delete',

            // Laboratorios / Proveedores
            'laboratories.view',
            'laboratories.create',
            'laboratories.edit',
            'laboratories.delete',

            // Clientes
            'clients.view',
            'clients.create',
            'clients.edit',
            'clients.delete',

            // Productos
            'products.view',
            'products.create',
            'products.edit',
            'products.delete',

            // Lotes
            'batches.view',
            'batches.create',
            'batches.edit',
            'batches.delete',

            // Ingresos
            'entries.view',
            'entries.create',
            'entries.edit',
            'entries.confirm',
            'entries.cancel',

            // Salidas / Despachos
            'departures.view',
            'departures.create',
            'departures.edit',
            'departures.confirm',
            'departures.cancel',

            // Movimientos de stock (kardex)
            'stock_movements.view',

            // Reportes
            'reports.view',
            'reports.export',
        ];

        foreach ($permissions as $permission) {
            Permission::firstOrCreate(['name' => $permission]);
        }

        // ─── Roles ────────────────────────────────────────────────

        /**
         * SUPER ADMIN
         * Acceso total. No se le asignan permisos individuales,
         * usa gate-before en Spatie para bypassear todas las verificaciones.
         */
        $superAdmin = Role::firstOrCreate(['name' => 'super_admin']);
        // No necesita permisos explícitos; el gate-before lo cubre todo.
        // Ver: AuthServiceProvider o AppServiceProvider con Gate::before()

        /**
         * ADMIN
         * Todo excepto gestión de usuarios del sistema
         * y configuraciones críticas.
         */
        $admin = Role::firstOrCreate(['name' => 'admin']);
        $admin->syncPermissions([
            // Categorías
            'categories.view',
            'categories.create',
            'categories.edit',
            'categories.delete',

            // Laboratorios
            'laboratories.view',
            'laboratories.create',
            'laboratories.edit',
            'laboratories.delete',

            // Clientes
            'clients.view',
            'clients.create',
            'clients.edit',
            'clients.delete',

            // Productos
            'products.view',
            'products.create',
            'products.edit',
            'products.delete',

            // Lotes
            'batches.view',
            'batches.create',
            'batches.edit',
            'batches.delete',

            // Ingresos
            'entries.view',
            'entries.create',
            'entries.edit',
            'entries.confirm',
            'entries.cancel',

            // Salidas
            'departures.view',
            'departures.create',
            'departures.edit',
            'departures.confirm',
            'departures.cancel',

            // Movimientos
            'stock_movements.view',

            // Reportes
            'reports.view',
            'reports.export',
        ]);

        /**
         * EMPLOYEE
         * Puede operar el día a día: crear ingresos/salidas,
         * ver productos/lotes, pero no administrar catálogos
         * ni acceder a reportes.
         */
        $employee = Role::firstOrCreate(['name' => 'employee']);
        $employee->syncPermissions([
            // Solo lectura en catálogos
            'categories.view',
            'laboratories.view',
            'clients.view',
            'products.view',

            // Lotes: puede ver y crear (al registrar ingresos)
            'batches.view',
            'batches.create',

            // Ingresos: puede crear y confirmar los suyos
            'entries.view',
            'entries.create',
            'entries.confirm',

            // Salidas: puede crear y confirmar
            'departures.view',
            'departures.create',
            'departures.confirm',

            // Kardex: solo lectura
            'stock_movements.view',
        ]);

        $this->command->info('✅ Roles y permisos creados correctamente.');
    }
}
