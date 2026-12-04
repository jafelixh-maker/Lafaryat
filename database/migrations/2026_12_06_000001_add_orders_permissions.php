<?php

use Illuminate\Database\Migrations\Migration;
use Spatie\Permission\Models\Permission;
use Spatie\Permission\Models\Role;
use Spatie\Permission\PermissionRegistrar;

/**
 * Permisos de Pedidos y perfil "Representante de ventas".
 * - orders.*            → el representante ve stock y hace/anula sus pedidos
 * - order_processing.*  → almacén ve los pedidos (en Productos), los toma y confirma
 */
return new class extends Migration
{
    public function up(): void
    {
        app(PermissionRegistrar::class)->forgetCachedPermissions();

        foreach (['orders.view', 'orders.create', 'orders.cancel', 'order_processing.view', 'order_processing.confirm'] as $name) {
            Permission::firstOrCreate(['name' => $name, 'guard_name' => 'web']);
        }

        Role::firstOrCreate(['name' => 'sales_rep', 'guard_name' => 'web'])
            ->givePermissionTo(['orders.view', 'orders.create', 'orders.cancel']);

        // El personal de almacén atiende los pedidos
        Role::where('name', 'employee')->first()
            ?->givePermissionTo(['order_processing.view', 'order_processing.confirm']);

        app(PermissionRegistrar::class)->forgetCachedPermissions();
    }

    public function down(): void
    {
        app(PermissionRegistrar::class)->forgetCachedPermissions();

        Role::where('name', 'sales_rep')->whereDoesntHave('users')->delete();
        Permission::whereIn('name', ['orders.view', 'orders.create', 'orders.cancel', 'order_processing.view', 'order_processing.confirm'])->delete();
    }
};
