<?php

namespace App\Http\Controllers;

use App\Models\RolePolicy;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;
use Spatie\Permission\Models\Permission;
use Spatie\Permission\Models\Role;

/**
 * Perfiles: qué módulos ve cada perfil y sus reglas de sesión.
 * Solo lo administra el super admin.
 */
class RoleController extends Controller
{
    /** Módulos del sistema (prefijo de permiso => nombre visible) */
    public const MODULES = [
        'departures' => 'Salidas',
        'entries' => 'Ingresos',
        'stock_movements' => 'Movimientos',
        'clients' => 'Clientes',
        'laboratories' => 'Laboratorios',
        'categories' => 'Categorías',
        'products' => 'Productos',
        'batches' => 'Lotes',
        'reports' => 'Reportes',
        'users' => 'Usuarios',
        'orders' => 'Pedidos (representante)',
        'order_processing' => 'Atender pedidos (almacén)',
        'inventory' => 'Importar inventario',
    ];

    /** Perfil que nunca se puede eliminar */
    private const BASE_ROLES = ['super_admin'];

    public function index(): Response
    {
        $roles = Role::with('permissions:id,name')
            ->withCount('users')
            ->orderBy('id')
            ->get()
            ->map(function (Role $role) {
                $names = $role->permissions->pluck('name');
                $policy = RolePolicy::where('role_id', $role->id)->first();

                $modules = [];

                foreach (array_keys(self::MODULES) as $module) {
                    $all = $this->modulePermissions($module);
                    $owned = $names->filter(fn ($n) => Str::startsWith($n, "{$module}."));

                    $modules[$module] = match (true) {
                        $role->name === 'super_admin' => 'full',
                        $owned->isEmpty() || ! $owned->contains("{$module}.view") => 'none',
                        $owned->count() >= count($all) => 'full',
                        default => 'view',
                    };
                }

                return [
                    'id' => $role->id,
                    'name' => $role->name,
                    'users_count' => $role->users_count,
                    'locked' => $role->name === 'super_admin',
                    'deletable' => ! in_array($role->name, self::BASE_ROLES, true) && $role->users_count === 0,
                    'modules' => $modules,
                    'idle_minutes' => $policy?->idle_minutes,
                    'password_days' => $policy?->password_days,
                ];
            });

        return Inertia::render('Roles/index', [
            'roles' => $roles,
            'modules' => collect(self::MODULES)->map(fn ($label, $key) => ['key' => $key, 'label' => $label])->values(),
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $data = $request->validate([
            'name' => ['required', 'string', 'max:40', Rule::unique('roles', 'name')],
        ], [
            'name.required' => 'Escribe el nombre del perfil.',
            'name.unique' => 'Ya existe un perfil con ese nombre.',
        ]);

        Role::create(['name' => trim($data['name']), 'guard_name' => 'web']);

        return back()->with('success', 'Perfil creado. Ahora elige sus módulos.');
    }

    public function update(Request $request, Role $role): RedirectResponse
    {
        $data = $request->validate([
            'modules' => ['array'],
            'modules.*' => [Rule::in(['none', 'view', 'full'])],
            'idle_minutes' => ['nullable', 'integer', 'min:1', 'max:1440'],
            'password_days' => ['nullable', 'integer', 'min:1', 'max:3650'],
        ]);

        // El super admin siempre ve todo; solo se guardan sus reglas de sesión
        if ($role->name !== 'super_admin') {
            $permissions = [];

            foreach (array_keys(self::MODULES) as $module) {
                $level = $data['modules'][$module] ?? 'none';

                if ($level === 'view') {
                    $permissions[] = "{$module}.view";
                } elseif ($level === 'full') {
                    array_push($permissions, ...$this->modulePermissions($module));
                }
            }

            $role->syncPermissions($permissions);
        }

        RolePolicy::updateOrCreate(
            ['role_id' => $role->id],
            [
                'idle_minutes' => $data['idle_minutes'] ?? null,
                'password_days' => $data['password_days'] ?? null,
            ],
        );

        return back()->with('success', 'Perfil actualizado.');
    }

    public function destroy(Role $role): RedirectResponse
    {
        if (in_array($role->name, self::BASE_ROLES, true) || $role->users()->exists()) {
            return back()->with('error', 'Este perfil no se puede eliminar.');
        }

        $role->delete();

        return back()->with('success', 'Perfil eliminado.');
    }

    /** @return list<string> */
    private function modulePermissions(string $module): array
    {
        return Permission::where('name', 'like', "{$module}.%")->pluck('name')->all();
    }
}
