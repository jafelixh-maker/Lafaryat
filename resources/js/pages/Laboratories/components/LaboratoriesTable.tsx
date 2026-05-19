import { useForm } from '@inertiajs/react'
import type { ColumnDef } from '@tanstack/react-table'
import { MoreHorizontal, Pencil, Trash2, Mail, Phone } from 'lucide-react'
import { useState } from 'react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
    DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import type { Laboratory } from '@/types'
import { ConfirmDialog } from '@/components/ConfirmDialog'
import { DataTable } from '@/components/DataTable'

interface Props {
    laboratories: Laboratory[]
    onEdit: (laboratory: Laboratory) => void
}

export function LaboratoriesTable({ laboratories, onEdit }: Props) {
    const [deleting, setDeleting] = useState<Laboratory | null>(null)
    const { delete: destroy, processing } = useForm()

    function handleDelete() {
        if (!deleting) {
            return
        }

        destroy(`/laboratories/${deleting.id}`, {
            onSuccess: () => setDeleting(null),
        })
    }

    const columns: ColumnDef<Laboratory>[] = [
        {
            accessorKey: 'name',
            header: 'Nombre',
            cell: ({ row }) => (
                <div>
                    <p className="font-medium text-gray-900">{row.original.name}</p>
                    {row.original.ruc && (
                        <p className="text-xs text-gray-500">RUC: {row.original.ruc}</p>
                    )}
                </div>
            ),
        },
        {
            accessorKey: 'contact_name',
            header: 'Persona de contacto',
            cell: ({ row }) =>
                row.original.contact_name
                    ? <span className="text-gray-700">{row.original.contact_name}</span>
                    : <span className="text-gray-400 italic">—</span>,
        },
        {
            id: 'contact_info',
            header: 'Teléfono / Email',
            cell: ({ row }) => (
                <div className="space-y-1">
                    {row.original.phone && (
                        <div className="flex items-center gap-1 text-sm text-gray-600">
                            <Phone className="h-3 w-3" />
                            {row.original.phone}
                        </div>
                    )}
                    {row.original.email && (
                        <div className="flex items-center gap-1 text-sm text-gray-600">
                            <Mail className="h-3 w-3" />
                            {row.original.email}
                        </div>
                    )}
                    {!row.original.phone && !row.original.email && (
                        <span className="text-gray-400 italic text-sm">—</span>
                    )}
                </div>
            ),
        },
        {
            accessorKey: 'products_count',
            header: 'Productos',
            cell: ({ row }) => (
                <Badge variant="secondary">{row.original.products_count ?? 0}</Badge>
            ),
        },
        {
            accessorKey: 'is_active',
            header: 'Estado',
            cell: ({ row }) => row.original.is_active
                ? <Badge className="bg-green-100 text-green-800 border-green-200" variant="outline">Activo</Badge>
                : <Badge className="bg-gray-100 text-gray-600 border-gray-200" variant="outline">Inactivo</Badge>,
        },
        {
            id: 'actions',
            header: '',
            cell: ({ row }) => (
                <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="sm" className="h-8 w-8 p-0">
                            <MoreHorizontal className="h-4 w-4" />
                        </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                        <DropdownMenuItem onClick={() => onEdit(row.original)}>
                            <Pencil className="h-4 w-4 mr-2" />
                            Editar
                        </DropdownMenuItem>
                        <DropdownMenuItem
                            onClick={() => setDeleting(row.original)}
                            className="text-red-600 focus:text-red-600"
                        >
                            <Trash2 className="h-4 w-4 mr-2" />
                            Eliminar
                        </DropdownMenuItem>
                    </DropdownMenuContent>
                </DropdownMenu>
            ),
        },
    ]

    return (
        <>
            <DataTable
                columns={columns}
                data={laboratories}
                emptyMessage="No hay laboratorios/proveedores registrados."
            />
            <ConfirmDialog
                open={!!deleting}
                onOpenChange={(open) => !open && setDeleting(null)}
                title="¿Eliminar laboratorio?"
                description={`Estás a punto de eliminar "${deleting?.name}". Solo es posible si no tiene productos asignados.`}
                confirmLabel={processing ? 'Eliminando...' : 'Eliminar'}
                onConfirm={handleDelete}
            />
        </>
    )
}