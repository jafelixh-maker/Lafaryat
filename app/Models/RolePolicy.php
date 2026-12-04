<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Spatie\Permission\Models\Role;

/**
 * Reglas de seguridad de un perfil (rol):
 * - idle_minutes: minutos sin actividad antes de cerrar la sesión.
 * - password_days: días de vigencia de la contraseña.
 * Vacío = sin límite.
 */
class RolePolicy extends Model
{
    protected $fillable = ['role_id', 'idle_minutes', 'password_days'];

    protected $casts = [
        'idle_minutes' => 'integer',
        'password_days' => 'integer',
    ];

    public function role(): BelongsTo
    {
        return $this->belongsTo(Role::class);
    }
}
