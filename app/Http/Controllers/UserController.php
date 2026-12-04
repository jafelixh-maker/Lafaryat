<?php

namespace App\Http\Controllers;

use App\Http\Requests\User\StoreUserRequest;
use App\Http\Requests\User\UpdateUserRequest;
use App\Models\User;
use App\Services\UserService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\Rules\Password;
use Inertia\Inertia;
use Inertia\Response;
use Spatie\Permission\Models\Role;

class UserController extends Controller
{
    public function __construct(private readonly UserService $service) {}

    public function index(Request $request): Response
    {
        $this->authorize('users.view');

        $users = User::with('roles')
            ->when($request->search, fn($q) => $q->where(fn($q) => $q
                ->where('name', 'like', "%{$request->search}%")
                ->orWhere('username', 'like', "%{$request->search}%")
                ->orWhere('email', 'like', "%{$request->search}%")))
            ->when($request->role, fn($q) => $q->role($request->role))
            ->latest()
            ->paginate(15)
            ->withQueryString();

        $users->through(function ($user) {
            $user->role = $user->roles->first()?->name;
            return $user;
        });

        return Inertia::render('Users/index', [
            'users'   => $users,
            'filters' => $request->only(['search', 'role']),
            'roles'   => $this->getAssignableRoles(),
        ]);
    }

    public function store(StoreUserRequest $request): RedirectResponse
    {
        $this->service->create($request->validated());

        return back()->with('success', 'Usuario creado correctamente.');
    }

    public function update(UpdateUserRequest $request, User $user): RedirectResponse
    {
        $this->service->update($user, $request->validated());

        return back()->with('success', 'Usuario actualizado correctamente.');
    }

    /**
     * El administrador asigna una contraseña nueva al usuario.
     */
    public function setPassword(Request $request, User $user): RedirectResponse
    {
        $this->authorize('users.edit');

        // Solo el super admin puede cambiar la contraseña de otro super admin
        abort_if($user->isSuperAdmin() && ! $request->user()->isSuperAdmin(), 403);

        $data = $request->validate([
            'password' => ['required', 'confirmed', Password::min(8)->letters()->numbers()],
        ], [
            'password.required' => 'Escribe la nueva contraseña.',
            'password.confirmed' => 'Las contraseñas no coinciden.',
        ]);

        $user->update(['password' => Hash::make($data['password'])]);

        return back()->with('success', "Contraseña de {$user->name} actualizada.");
    }

    private function getAssignableRoles(): \Illuminate\Support\Collection
    {
        /** @var \App\Models\User $user */
        $user = auth()->user();

        if ($user->isSuperAdmin()) {
            return Role::orderBy('id')->get(['id', 'name']);
        }

        return Role::where('name', '!=', 'super_admin')->orderBy('id')->get(['id', 'name']);
    }
}
