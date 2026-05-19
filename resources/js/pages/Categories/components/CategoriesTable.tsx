import { useForm } from '@inertiajs/react'
import type { ColumnDef } from '@tanstack/react-table'
import { MoreHorizontal, Pencil, Trash2, ChevronRight } from 'lucide-react'
import { useState } from 'react'
import { ConfirmDialog } from '@/components/ui/ConfirmDialog'
import { DataTable } from '@/components/ui/DataTable'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import type { Category } from '@/types'

interface Props {
    categories: Category[]
    onEdit: (category: Category) => void
}

export function CategoriesTable({ categories, onEdit }: Props) {
    const [deleting, setDeleting] = useState<Category | null>(null)
    const { delete: destroy, processing } = useForm()

    function handleDelete() {
        if (!deleting) {
            return
        }

        destroy(route('categories.destroy', deleting.id), {
            onSuccess: () => setDeleting(null),
        })
    }

    const columns: ColumnDef<Category>[] = [
        {
            accessorKey: 'name',
            header: 'Nombre',
            cell: ({ row }) => (
                <div className="flex items-center gap-2">
                    {row.original.parent && (
                        <ChevronRight className="h-3 w-3 text-gray-400" />
                    )}
                    <span className="font-medium text-gray-900">{row.original.name}</span>
                </div>
            ),
        },
        {
            accessorKey: 'parent.name',
            header: 'Categoría padre',
            cell: ({ row }) =>
                row.original.parent ? (
                    <span className="text-gray-600">{row.original.parent.name}</span>
                ) : (
                    <span className="text-gray-400 italic">—</span>
                ),
        },
        {
            accessorKey: 'children_count',
            header: 'Subcategorías',
            cell: ({ row }) => (
                <Badge variant="secondary">{row.original.children_count ?? 0}</Badge>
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
            cell: ({ row }) =>
                row.original.is_active ? (
                    <Badge className="bg-green-100 text-green-800 border-green-200" variant="outline">
                        Activa
                    </Badge>
                ) : (
                    <Badge className="bg-gray-100 text-gray-600 border-gray-200" variant="outline">
                        Inactiva
                    </Badge>
                ),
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
                data={categories}
                emptyMessage="No hay categorías registradas."
            />

            <ConfirmDialog
                open={!!deleting}
                onOpenChange={(open) => !open && setDeleting(null)}
                title="¿Eliminar categoría?"
                description={`Estás a punto de eliminar "${deleting?.name}". Las subcategorías quedarán sin categoría padre. Esta acción no se puede deshacer.`}
                confirmLabel={processing ? 'Eliminando...' : 'Eliminar'}
                onConfirm={handleDelete}
            />
        </>
    )
}