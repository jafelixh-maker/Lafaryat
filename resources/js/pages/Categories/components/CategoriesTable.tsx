"use client"

import { useForm } from '@inertiajs/react'
import type { ColumnDef } from '@tanstack/react-table'
import { MoreHorizontal, Pencil, Trash2, ChevronRight, Tag, Layers } from 'lucide-react'
import { useState } from 'react'
import { ConfirmDialog } from '@/components/ConfirmDialog'
import { DataTable } from '@/components/DataTable'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import {
    DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger,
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

        destroy(`/categories/${deleting.id}`, {
            onSuccess: () => setDeleting(null),
        })
    }

    const columns: ColumnDef<Category>[] = [
        {
            accessorKey: 'name',
            header: 'Estructura de Categoría',
            cell: ({ row }) => {
                const isSubcategory = !!row.original.parent

                return (
                    <div className="flex items-center gap-2">
                        {isSubcategory ? (
                            <div className="flex items-center gap-1 pl-4">
                                <ChevronRight className="h-3 w-3 text-primary animate-pulse" />
                                <span className="font-semibold text-slate-700 text-xs bg-slate-50 border border-slate-100 px-2 py-0.5 rounded">
                                    {row.original.name}
                                </span>
                            </div>
                        ) : (
                            <div className="flex items-center gap-2">
                                <div className="p-1 rounded-md bg-primary/5 text-primary">
                                    <Tag className="h-3.5 w-3.5" />
                                </div>
                                <span className="font-bold text-slate-900 text-sm tracking-tight">
                                    {row.original.name}
                                </span>
                            </div>
                        )}
                    </div>
                )
            },
        },
        {
            accessorKey: 'parent.name',
            header: 'Categoría Padre',
            cell: ({ row }) =>
                row.original.parent ? (
                    <Badge variant="outline" className="text-[11px] font-bold rounded-md bg-primary/5 text-primary border-primary/10">
                        {row.original.parent.name}
                    </Badge>
                ) : (
                    <span className="text-slate-400 italic text-xs font-medium">— Raíz Principal —</span>
                ),
        },
        {
            accessorKey: 'children_count',
            header: 'Subcategorías',
            cell: ({ row }) => (
                <Badge variant="secondary" className="font-mono font-bold text-xs rounded-md px-2 py-0">
                    {row.original.children_count ?? 0}
                </Badge>
            ),
        },
        {
            accessorKey: 'products_count',
            header: 'Catálogo de Fármacos',
            cell: ({ row }) => (
                <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-700">
                    <Layers className="h-3.5 w-3.5 text-slate-400" />
                    <span>{row.original.products_count ?? 0} <span className="text-[10px] text-slate-400 font-normal">uds.</span></span>
                </div>
            ),
        },
        {
            accessorKey: 'is_active',
            header: 'Estado',
            cell: ({ row }) =>
                row.original.is_active ? (
                    <Badge className="bg-emerald-50 text-emerald-700 border-emerald-100 rounded-lg text-[11px] font-semibold px-2 py-0.5" variant="outline">
                        Activa
                    </Badge>
                ) : (
                    <Badge className="bg-amber-50 text-amber-700 border-amber-200 rounded-lg text-[11px] font-semibold px-2 py-0.5" variant="outline">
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
                        <Button variant="ghost" size="icon" className="h-8 w-8 p-0 rounded-xl hover:bg-slate-100 text-slate-500">
                            <MoreHorizontal className="h-4 w-4" />
                        </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end" className="rounded-xl shadow-xl border-slate-100 min-w-[120px]">
                        <DropdownMenuItem className="text-xs font-medium cursor-pointer" onClick={() => onEdit(row.original)}>
                            <Pencil className="h-3.5 w-3.5 mr-2 text-slate-400" />
                            Editar
                        </DropdownMenuItem>
                        <DropdownMenuItem
                            onClick={() => setDeleting(row.original)}
                            className="text-xs font-semibold text-rose-600 focus:text-rose-700 focus:bg-rose-50/50 cursor-pointer"
                        >
                            <Trash2 className="h-3.5 w-3.5 mr-2" />
                            Eliminar
                        </DropdownMenuItem>
                    </DropdownMenuContent>
                </DropdownMenu>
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