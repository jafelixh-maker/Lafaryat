<?php

namespace App\Http\Controllers;

use App\Http\Requests\User\StoreUserRequest;
use App\Http\Requests\User\UpdateUserRequest;
use App\Models\User;
use App\Services\UserService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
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

    public function destroy(User $user): RedirectResponse
    {
        $this->authorize('users.delete');

        $this->service->delete($user);

        return back()->with('success', 'Usuario eliminado correctamente.');
    }

    public function resetPassword(User $user): RedirectResponse
    {
        $this->authorize('users.edit');

        $tempPassword = $this->service->resetPassword($user);

        return back()->with('success', "Contraseña reseteada. Nueva contraseña temporal: {$tempPassword}");
    }

    private function getAssignableRoles(): \Illuminate\Support\Collection
    {
        /** @var \App\Models\User $user */
        $user = auth()->user();

        if ($user->isSuperAdmin()) {
            return Role::all(['id', 'name']);
        }

        return Role::whereIn('name', ['admin', 'employee'])->get(['id', 'name']);
    }
}
