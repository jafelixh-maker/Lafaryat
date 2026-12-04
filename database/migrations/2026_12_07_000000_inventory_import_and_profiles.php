<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;
use Spatie\Permission\Models\Permission;
use Spatie\Permission\Models\Role;
use Spatie\Permission\PermissionRegistrar;

/**
 * - Lotes sin fecha de vencimiento registrada (el inventario del proveedor a veces no la trae).
 * - Permiso para importar inventario desde Excel.
 * - Perfiles: Jefe de almacén, Gerente general y Digitadora de administración.
 *   (El "Personal de almacén" pasa a mostrarse como "Auxiliar de almacén".)
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::table('batches', function (Blueprint $table) {
            $table->date('expiration_date')->nullable()->change();
        });

        app(PermissionRegistrar::class)->forgetCachedPermissions();

        Permission::firstOrCreate(['name' => 'inventory.import', 'guard_name' => 'web']);

        $all = Permission::pluck('name')->all();
        $except = fn (array $prefixes) => array_values(array_filter($all, fn ($p) => ! collect($prefixes)->contains(fn ($x) => str_starts_with($p, $x))));

        $profiles = [
            // Acceso a todo (Perfiles queda solo para el super admin)
            'general_manager' => $all,
            // Todo lo del almacén y la administración, menos crear usuarios
            'warehouse_chief' => $except(['users.create', 'users.edit', 'users.delete']),
            // Registra documentos y mantiene catálogos; consulta movimientos y reportes
            'admin_clerk' => [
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
            ],
        ];

        foreach ($profiles as $name => $permissions) {
            $role = Role::firstOrCreate(['name' => $name, 'guard_name' => 'web']);

            // Si el super admin ya lo ajustó, no se pisan sus cambios
            // En una base nueva (pruebas) los permisos aún no existen: los asigna el seeder después
            if ($role->wasRecentlyCreated) {
                $role->syncPermissions(array_values(array_intersect($permissions, $all)));
            }
        }

        app(PermissionRegistrar::class)->forgetCachedPermissions();
    }

    public function down(): void
    {
        Role::whereIn('name', ['general_manager', 'warehouse_chief', 'admin_clerk'])->whereDoesntHave('users')->delete();
        Permission::where('name', 'inventory.import')->delete();
    }
};
