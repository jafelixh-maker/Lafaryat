<?php

namespace App\Models;

// use Illuminate\Contracts\Auth\MustVerifyEmail;
use Database\Factories\UserFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Attributes\Hidden;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Laravel\Fortify\Contracts\PasskeyUser;
use Laravel\Fortify\PasskeyAuthenticatable;
use Laravel\Fortify\TwoFactorAuthenticatable;
use Spatie\Permission\Traits\HasRoles;

#[Fillable(['name', 'username', 'email', 'password', 'is_active', 'access_expires_at'])]
#[Hidden(['password', 'two_factor_secret', 'two_factor_recovery_codes', 'remember_token'])]
class User extends Authenticatable implements PasskeyUser
{
    /** @use HasFactory<UserFactory> */
    use HasFactory, Notifiable, PasskeyAuthenticatable, TwoFactorAuthenticatable, HasRoles;

    /**
     * Get the attributes that should be cast.
     *
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'email_verified_at' => 'datetime',
            'password' => 'hashed',
            'two_factor_confirmed_at' => 'datetime',
            'is_active' => 'boolean',
            'access_expires_at' => 'date:Y-m-d',
            'password_changed_at' => 'datetime',
        ];
    }

    protected static function booted(): void
    {
        // Cada vez que cambia la contraseña se reinicia su vigencia
        static::saving(function (User $user) {
            if ($user->isDirty('password')) {
                $user->password_changed_at = now();
            }
        });
    }

    /**
     * Reglas del perfil del usuario (inactividad y vigencia de contraseña).
     */
    public function accountPolicy(): ?RolePolicy
    {
        $roleId = $this->roles->first()?->id;

        return $roleId ? RolePolicy::where('role_id', $roleId)->first() : null;
    }

    public function accessExpired(): bool
    {
        // El super admin nunca se desactiva
        if ($this->isSuperAdmin()) {
            return false;
        }

        return ! $this->is_active
            || ($this->access_expires_at && $this->access_expires_at->copy()->endOfDay()->isPast());
    }

    public function passwordExpired(): bool
    {
        $days = $this->accountPolicy()?->password_days;

        if (! $days) {
            return false;
        }

        $changed = $this->password_changed_at ?? $this->created_at;

        return $changed !== null && $changed->copy()->addDays($days)->isPast();
    }
    // ─── Relaciones ───────────────────────────────────────────────

    public function entries(): HasMany
    {
        return $this->hasMany(Entry::class);
    }

    public function departures(): HasMany
    {
        return $this->hasMany(Departure::class);
    }

    public function stockMovements(): HasMany
    {
        return $this->hasMany(StockMovement::class);
    }

    // ─── Helpers ──────────────────────────────────────────────────

    public function isSuperAdmin(): bool
    {
        return $this->hasRole('super_admin');
    }

    public function isEmployee(): bool
    {
        return $this->hasRole('employee');
    }

    /**
     * Devuelve el rol principal del usuario (el primero asignado)
     * útil para mostrar en la UI
     */
    public function primaryRole(): string
    {
        return $this->roles->first()?->name ?? 'sin rol';
    }
}
