"use client"

import { useForm } from '@inertiajs/react'
import type { ColumnDef } from '@tanstack/react-table'
import { Pencil, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { ConfirmDialog } from '@/components/ConfirmDialog'
import { DataTable } from '@/components/DataTable'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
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

        destroy(`/categories/${deleting.id}`, {
            onSuccess: () => setDeleting(null),
        })
    }

    const columns: ColumnDef<Category>[] = [
        {
            accessorKey: 'name',
            header: 'Categoría',
            cell: ({ row }) => {
                const isSubcategory = !!row.original.parent

                return isSubcategory ? (
                    <span className="flex items-center gap-2 pl-5 text-[15px] text-slate-700">
                        <span className="text-slate-300">└</span>
                        {row.original.name}
                    </span>
                ) : (
                    <span className="text-[15px] font-semibold text-slate-900">{row.original.name}</span>
                )
            },
        },
        {
            accessorKey: 'parent.name',
            header: 'Pertenece a',
            cell: ({ row }) =>
                row.original.parent ? (
                    <span className="text-sm text-[#004f7d]">{row.original.parent.name}</span>
                ) : (
                    <span className="text-sm text-slate-400">Categoría principal</span>
                ),
        },
        {
            accessorKey: 'children_count',
            header: 'Subcategorías',
            cell: ({ row }) => <span className="font-mono text-sm font-semibold text-slate-700">{row.original.children_count ?? 0}</span>,
        },
        {
            accessorKey: 'products_count',
            header: 'Productos',
            cell: ({ row }) => <span className="font-mono text-sm font-bold text-slate-900">{row.original.products_count ?? 0}</span>,
        },
        {
            accessorKey: 'is_active',
            header: 'Estado',
            cell: ({ row }) =>
                row.original.is_active ? (
                    <Badge className="rounded-full border-emerald-100 bg-emerald-50 px-2 py-0.5 text-xs font-semibold text-emerald-700" variant="outline">Activa</Badge>
                ) : (
                    <Badge className="rounded-full border-amber-200 bg-amber-50 px-2 py-0.5 text-xs font-semibold text-amber-700" variant="outline">Inactiva</Badge>
                ),
        },
        {
            id: 'actions',
            header: '',
            cell: ({ row }) => (
                <div className="flex justify-end gap-1">
                    <Button variant="outline" size="sm" className="h-8 px-2.5 text-xs" onClick={() => onEdit(row.original)}>
                        <Pencil className="mr-1 size-3.5" /> Editar
                    </Button>
                    <Button variant="ghost" size="icon" className="size-8 text-rose-500" title="Eliminar categoría" onClick={() => setDeleting(row.original)}>
                        <Trash2 className="size-4" />
                    </Button>
                </div>
            ),
        },
    ]

    return (
        <>
            {/* Contenedor Unificado Card con padding e idéntico look semántico */}
            <Card className=" bg-white shadow-none border-none rounded-xl overflow-hidden">
                <CardContent className="p-0">
                    <DataTable
                        columns={columns}
                        data={categories}
                        emptyMessage="No hay categorías registradas."
                    />
                </CardContent>
            </Card>

            <ConfirmDialog
                open={!!deleting}
                onOpenChange={(open) => !open && setDeleting(null)}
                title="¿Dar de baja a la categoría comercial?"
                description={`Estás por eliminar la categoría "${deleting?.name}". Ten en cuenta que si cuenta con subcategorías dependientes, estas quedarán huérfanas sin categoría raíz en el catálogo general.`}
                confirmLabel={processing ? 'Eliminando...' : 'Eliminar Categoría'}
                variant="destructive"
                onConfirm={handleDelete}
            />
        </>
    )
}