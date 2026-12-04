import { usePage } from '@inertiajs/react';
import type { User } from '@/types';

/**
 * Indica si el usuario actual tiene un permiso (p. ej. "clients.view").
 * El super admin recibe ["*"] y puede todo.
 */
export function useCan() {
    const { auth } = usePage().props as { auth: { user: User | null } };
    const permissions = auth?.user?.permissions ?? [];

    return (permission: string) => permissions.includes('*') || permissions.includes(permission);
}

/** Nombres visibles de los perfiles */
export const ROLE_LABELS: Record<string, string> = {
    super_admin: 'Super Admin',
    admin: 'Administrador',
    employee: 'Personal de almacén',
    sales_rep: 'Representante de ventas',
};

export function roleLabel(name?: string | null): string {
    if (!name) {
        return 'Sin perfil';
    }

    return ROLE_LABELS[name] ?? name;
}
