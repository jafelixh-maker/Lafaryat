<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Symfony\Component\HttpFoundation\Response;

/**
 * Aplica las reglas del perfil del usuario en cada petición:
 * - Usuario desactivado o con acceso vencido: se cierra la sesión.
 * - Inactividad mayor a la permitida: se cierra la sesión.
 * - Contraseña vencida: debe cambiarla antes de seguir.
 */
class EnforceAccountPolicy
{
    /** Rutas permitidas mientras la contraseña está vencida */
    private const PASSWORD_CHANGE_ROUTES = [
        'security.edit',
        'user-password.update',
        'password.confirm',
        'password.confirm.store',
        'password.confirmation',
        'logout',
    ];

    public function handle(Request $request, Closure $next): Response
    {
        $user = $request->user();

        if (! $user) {
            return $next($request);
        }

        if ($user->accessExpired()) {
            return $this->logout($request, 'Tu acceso al sistema está desactivado o venció. Comunícate con el administrador.');
        }

        $policy = $user->accountPolicy();

        if ($policy?->idle_minutes) {
            $last = (int) $request->session()->get('last_activity_at', 0);

            if ($last > 0 && now()->timestamp - $last > $policy->idle_minutes * 60) {
                return $this->logout($request, 'Tu sesión se cerró por inactividad. Vuelve a ingresar.');
            }
        }

        $request->session()->put('last_activity_at', now()->timestamp);

        if ($user->passwordExpired() && ! $request->routeIs(...self::PASSWORD_CHANGE_ROUTES)) {
            return redirect()->route('security.edit')
                ->with('warning', 'Tu contraseña venció. Cámbiala para seguir usando el sistema.');
        }

        return $next($request);
    }

    private function logout(Request $request, string $message): Response
    {
        Auth::guard('web')->logout();

        $request->session()->invalidate();
        $request->session()->regenerateToken();

        return redirect()->route('login')->with('status', $message);
    }
}
