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

            // Pedidos de representantes de ventas
            'orders.view',
            'orders.create',
            'orders.cancel',

            // Atención de pedidos (almacén)
            'order_processing.view',
            'order_processing.confirm',

            // Toma de inventario desde Excel
            'inventory.import',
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

            // Atiende los pedidos de los representantes
            'order_processing.view',
            'order_processing.confirm',
        ]);

        /**
         * REPRESENTANTE DE VENTAS
         * Ve el stock y hace pedidos; almacén los atiende.
         */
        Role::firstOrCreate(['name' => 'sales_rep'])->syncPermissions([
            'orders.view',
            'orders.create',
            'orders.cancel',
        ]);

        /**
         * GERENTE GENERAL: todo. JEFE DE ALMACÉN: todo menos administrar usuarios.
         * DIGITADORA DE ADMINISTRACIÓN: documentos, catálogos y reportes.
         */
        $all = Permission::pluck('name')->all();
        Role::firstOrCreate(['name' => 'general_manager'])->syncPermissions($all);
        Role::firstOrCreate(['name' => 'warehouse_chief'])->syncPermissions(
            array_values(array_diff($all, ['users.create', 'users.edit', 'users.delete']))
        );
        Role::firstOrCreate(['name' => 'admin_clerk'])->syncPermissions([
            'clients.view', 'clients.create', 'clients.edit',
            'laboratories.view', 'laboratories.create', 'laboratories.edit',
            'categories.view', 'categories.create', 'categories.edit',
            'products.view', 'products.create', 'products.edit',
            'batches.view',
            'entries.view', 'entries.create',
            'departures.view', 'departures.create',
            'stock_movements.view',
            'reports.view', 'reports.export',
            'orders.view',
        ]);

        $this->command->info('✅ Roles y permisos creados correctamente.');
    }
}
