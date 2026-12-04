<?php

use Illuminate\Database\Migrations\Migration;
use Spatie\Permission\Models\Permission;
use Spatie\Permission\PermissionRegistrar;

/**
 * La carga del inventario desde Excel la hace el equipo técnico con
 * `php artisan lafaryat:inventario`; ya no es una pantalla del sistema.
 */
return new class extends Migration
{
    public function up(): void
    {
        Permission::where('name', 'inventory.import')->delete();
        app(PermissionRegistrar::class)->forgetCachedPermissions();
    }

    public function down(): void
    {
        Permission::firstOrCreate(['name' => 'inventory.import', 'guard_name' => 'web']);
        app(PermissionRegistrar::class)->forgetCachedPermissions();
    }
};
