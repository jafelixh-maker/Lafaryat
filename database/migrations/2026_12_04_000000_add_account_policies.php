<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('users', function (Blueprint $table) {
            // Desactivar un usuario en lugar de eliminarlo
            $table->boolean('is_active')->default(true)->after('password');
            // Fecha hasta la que el usuario puede entrar (vacío = sin límite)
            $table->date('access_expires_at')->nullable()->after('is_active');
            // Para exigir el cambio de contraseña cada cierto tiempo
            $table->timestamp('password_changed_at')->nullable()->after('access_expires_at');
        });

        // Las contraseñas actuales cuentan desde hoy
        DB::table('users')->update(['password_changed_at' => now()]);

        // Políticas por perfil (rol): inactividad y vigencia de la contraseña
        Schema::create('role_policies', function (Blueprint $table) {
            $table->id();
            $table->foreignId('role_id')->unique()->constrained('roles')->cascadeOnDelete();
            $table->unsignedSmallInteger('idle_minutes')->nullable();
            $table->unsignedSmallInteger('password_days')->nullable();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('role_policies');

        Schema::table('users', function (Blueprint $table) {
            $table->dropColumn(['is_active', 'access_expires_at', 'password_changed_at']);
        });
    }
};
