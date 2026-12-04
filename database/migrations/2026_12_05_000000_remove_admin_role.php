<?php

use Illuminate\Database\Migrations\Migration;
use Spatie\Permission\Models\Role;
use Spatie\Permission\PermissionRegistrar;

/**
 * Quita el perfil "Administrador" (admin) si ningún usuario lo tiene.
 */
return new class extends Migration
{
    public function up(): void
    {
        $role = Role::where('name', 'admin')->first();

        if ($role && ! $role->users()->exists()) {
            $role->delete();
            app(PermissionRegistrar::class)->forgetCachedPermissions();
        }
    }

    public function down(): void
    {
        //
    }
};
