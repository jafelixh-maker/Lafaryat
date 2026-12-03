<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Str;

/**
 * El inicio de sesión pasa a ser por nombre de usuario; el correo queda opcional.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $table->string('username', 50)->nullable()->after('name');
        });

        // Usuarios existentes: el usuario sale de la parte del correo antes de la "@".
        $taken = [];
        foreach (DB::table('users')->orderBy('id')->get(['id', 'name', 'email']) as $user) {
            $base = Str::lower(Str::before((string) $user->email, '@'));
            $base = preg_replace('/[^a-z0-9._-]/', '', Str::ascii($base)) ?: 'usuario';
            $base = Str::limit($base, 40, '');

            $username = $base;
            for ($i = 2; in_array($username, $taken, true); $i++) {
                $username = $base.$i;
            }
            $taken[] = $username;

            DB::table('users')->where('id', $user->id)->update(['username' => $username]);
        }

        Schema::table('users', function (Blueprint $table) {
            $table->string('username', 50)->nullable(false)->change();
            $table->unique('username');
            $table->string('email')->nullable()->change();
        });
    }

    public function down(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $table->dropUnique(['username']);
            $table->dropColumn('username');
        });
    }
};
