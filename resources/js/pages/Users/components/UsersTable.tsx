import { useForm } from '@inertiajs/react'
import type { ColumnDef } from '@tanstack/react-table'
import { MoreHorizontal, Pencil, Trash2, KeyRound } from 'lucide-react'
import { useState } from 'react'
import { ConfirmDialog } from '@/components/ConfirmDialog'
import { DataTable } from '@/components/DataTable'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
    DropdownMenu, DropdownMenuContent, DropdownMenuItem,
    DropdownMenuSeparator, DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import type { User } from '@/types'

interface Props {
    users: User[]
    onEdit: (user: User) => void
}

const ROLE_CONFIG: Record<string, { label: string; className: string }> = {
    super_admin: { label: 'Super Admin', className: 'bg-purple-100 text-purple-800 border-purple-200' },
    admin: { label: 'Admin', className: 'bg-blue-100 text-blue-800 border-blue-200' },
    employee: { label: 'Empleado', className: 'bg-gray-100 text-gray-700 border-gray-200' },
}

export function UsersTable({ users, onEdit }: Props) {
    const [deleting, setDeleting] = useState<User | null>(null)
    const [resetting, setResetting] = useState<User | null>(null)
    const [tempPassword, setTempPassword] = useState<string | null>(null)
    const { delete: destroy, patch, processing } = useForm()

    function handleDelete() {

        if (!deleting) {
            return
        }

        destroy(`/users/${deleting.id}`, {
            onSuccess: () => setDeleting(null),
        })
    }

    function handleResetPassword() {
        if (!resetting) {
            return
        }

        patch(`/users/${resetting.id}/reset-password`, {
            onSuccess: (page) => {
                // El flash message trae la contraseña temporal
                const flash = (page.props as { flash?: { success?: string } }).flash

                if (flash?.success) {
                    const match = flash.success.match(/:\s*(\S+)$/)

                    if (match) {
                        setTempPassword(match[1])
                    }
                }

                setResetting(null)
            },
        })
    }

    const columns: ColumnDef<User>[] = [
        {
            accessorKey: 'name',
            header: 'Nombre',
            cell: ({ row }) => (
                <div>
                    <p className="font-medium text-gray-900">{row.original.name}</p>
                    <p className="text-xs text-gray-500">{row.original.email}</p>
                </div>
            ),
        },
        {
            id: 'role',
            header: 'Rol',
            cell: ({ row }) => {
                const role = row.original.role
                const config = ROLE_CONFIG[role ?? ''] ?? { label: role ?? '—', className: 'bg-gray-100 text-gray-600' }

                return (
                    <Badge variant="outline" className={`text-xs ${config.className}`}>
                        {config.label}
                    </Badge>
                )
            },
        },
        {
            accessorKey: 'created_at',
            header: 'Registrado',
            cell: ({ row }) => (
                <span className="text-sm text-gray-500">
                    {new Date(row.original.created_at ?? '').toLocaleDateString('es-PE')}
                </span>
            ),
        },
        {
            id: 'actions',
            header: '',
            cell: ({ row }) => {
                const u = row.original
                const isSuperAdmin = u.role === 'super_admin'

                return (
                    <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="sm" className="h-8 w-8 p-0">
                                <MoreHorizontal className="h-4 w-4" />
                            </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                            <DropdownMenuItem onClick={() => onEdit(u)}>
                                <Pencil className="h-4 w-4 mr-2" />
                                Editar
                            </DropdownMenuItem>
                            <DropdownMenuItem onClick={() => setResetting(u)}>
                                <KeyRound className="h-4 w-4 mr-2" />
                                Resetear contraseña
                            </DropdownMenuItem>
                            {!isSuperAdmin && (
                                <>
                                    <DropdownMenuSeparator />
                                    <DropdownMenuItem
                                        onClick={() => setDeleting(u)}
                                        className="text-red-600 focus:text-red-600"
                                    >
                                        <Trash2 className="h-4 w-4 mr-2" />
                                        Eliminar
                                    </DropdownMenuItem>
                                </>
                            )}
                        </DropdownMenuContent>
                    </DropdownMenu>
                )
            },
        },
    ]

    return (
        <>
            <DataTable
                columns={columns}
                data={users}
                emptyMessage="No hay usuarios registrados."
            />

            {/* Confirmar eliminación */}
            <ConfirmDialog
                open={!!deleting}
                onOpenChange={(open) => !open && setDeleting(null)}
                title="¿Eliminar usuario?"
                description={`Estás a punto de eliminar a "${deleting?.name}". Esta acción no se puede deshacer.`}
                confirmLabel={processing ? 'Eliminando...' : 'Eliminar'}
                variant="destructive"
                onConfirm={handleDelete}
            />

            {/* Confirmar reset de contraseña */}
            <ConfirmDialog
                open={!!resetting}
                onOpenChange={(open) => !open && setResetting(null)}
                title="¿Resetear contraseña?"
                description={`Se generará una contraseña temporal para "${resetting?.name}". Deberás compartírsela manualmente.`}
                confirmLabel={processing ? 'Procesando...' : 'Resetear'}
                variant="default"
                onConfirm={handleResetPassword}
            />

            {/* Modal con contraseña temporal */}
            {tempPassword && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
                    <div className="bg-white rounded-lg shadow-xl p-6 max-w-sm w-full mx-4 space-y-4">
                        <h3 className="text-lg font-semibold text-gray-900">
                            Contraseña temporal generada
                        </h3>
                        <p className="text-sm text-gray-600">
                            Comparte esta contraseña con el usuario. Solo se muestra una vez.
                        </p>
                        <div className="bg-gray-100 rounded-lg px-4 py-3 text-center">
                            <span className="font-mono text-xl font-bold text-gray-900 tracking-widest">
                                {tempPassword}
                            </span>
                        </div>
                        <Button
                            className="w-full"
                            onClick={() => {
                                navigator.clipboard.writeText(tempPassword)
                                setTempPassword(null)
                            }}
                        >
                            Copiar y cerrar
                        </Button>
                    </div>
                </div>
            )}
        </>
    )
}