"use client"

import { useForm } from '@inertiajs/react'
import type { ColumnDef } from '@tanstack/react-table'
import { MoreHorizontal, Pencil, Trash2, AlertTriangle, Pill } from 'lucide-react'
import { useState } from 'react'
import { ConfirmDialog } from '@/components/ConfirmDialog'
import { DataTable } from '@/components/DataTable'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import {
    DropdownMenu, DropdownMenuContent, DropdownMenuItem,
    DropdownMenuSeparator, DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import {
    Tooltip, TooltipContent, TooltipProvider, TooltipTrigger,
} from '@/components/ui/tooltip'
import type { Product } from '@/types'

interface Props {
    products: Product[]
    onEdit: (product: Product) => void
}

export function ProductsTable({ products, onEdit }: Props) {
    const [deleting, setDeleting] = useState<Product | null>(null)
    const { delete: destroy, processing } = useForm()

    function handleDelete() {
        if (!deleting) {
            return
        }

        destroy(`/products/${deleting.id}`, {
            onSuccess: () => setDeleting(null),
        })
    }

    const columns: ColumnDef<Product>[] = [
        {
            accessorKey: 'name',
            header: 'Medicamento / Fármaco',
            cell: ({ row }) => {
                const p = row.original
                const isLow = p.min_stock > 0 && p.current_stock <= p.min_stock

                return (
                    <div className="flex items-center gap-3">
                        <div className={`p-2 rounded-xl shrink-0 ${isLow ? 'bg-amber-50 text-amber-500' : 'bg-primary/5 text-primary'}`}>
                            <Pill className="h-4 w-4" />
                        </div>
                        <div className="min-w-0">
                            <div className="flex items-center gap-2">
                                <span className="font-bold text-slate-900 text-sm truncate">{p.name}</span>
                                {isLow && (
                                    <TooltipProvider delayDuration={100}>
                                        <Tooltip>
                                            <TooltipTrigger asChild>
                                                <AlertTriangle className="h-4 w-4 text-amber-500 shrink-0" />
                                            </TooltipTrigger>
                                            <TooltipContent className="bg-slate-900 text-white font-medium text-xs rounded-lg shadow-xl">
                                                Stock por debajo del mínimo requerido
                                            </TooltipContent>
                                        </Tooltip>
                                    </TooltipProvider>
                                )}
                            </div>
                            {p.sku && <p className="text-[10px] font-mono font-bold text-slate-400 mt-0.5">SKU: {p.sku}</p>}
                            {p.active_ingredient && (
                                <p className="text-[11px] text-slate-400 font-medium italic truncate max-w-[200px]">{p.active_ingredient}</p>
                            )}
                        </div>
                    </div>
                )
            },
        },
        {
            accessorKey: 'laboratory.name',
            header: 'Laboratorio',
            cell: ({ row }) => (
                <span className="text-xs font-semibold text-slate-700">{row.original.laboratory?.name ?? '—'}</span>
            ),
        },
        {
            accessorKey: 'category.name',
            header: 'Categoría',
            cell: ({ row }) => (
                <Badge variant="outline" className="text-[11px] font-bold rounded-md bg-primary/5 text-primary border-primary/10">
                    {row.original.category?.name ?? '—'}
                </Badge>
            ),
        },
        {
            accessorKey: 'current_stock',
            header: 'Existencias',
            cell: ({ row }) => {
                const p = row.original
                const isOut = p.current_stock <= 0
                const isLow = p.min_stock > 0 && p.current_stock <= p.min_stock

                return (
                    <div className="flex items-center gap-1 text-xs">
                        <span className={`font-bold font-mono text-sm tracking-tight ${isOut ? 'text-rose-600' : isLow ? 'text-amber-600' : 'text-slate-900'}`}>
                            {p.current_stock}
                        </span>
                        <span className="text-slate-400 font-medium">/ mín {p.min_stock}</span>
                    </div>
                )
            },
        },
        {
            accessorKey: 'sale_price',
            header: 'Precio Venta',
            cell: ({ row }) => (
                <span className="font-bold text-slate-900 tracking-tight text-sm">
                    S/ {parseFloat(row.original.sale_price).toFixed(2)}
                </span>
            ),
        },
        {
            accessorKey: 'requires_prescription',
            header: 'Receta',
            cell: ({ row }) => row.original.requires_prescription ? (
                <Badge className="bg-blue-50 text-blue-700 border-blue-100 rounded-lg text-[10px] font-bold px-2 py-0.5 shadow-none" variant="outline">
                    RETENER
                </Badge>
            ) : (
                <span className="text-slate-400 text-xs font-medium pl-2">No</span>
            ),
        },
        {
            accessorKey: 'is_active',
            header: 'Estado',
            cell: ({ row }) => row.original.is_active ? (
                <Badge className="bg-emerald-50 text-emerald-700 border-emerald-100 rounded-lg text-[11px] font-semibold px-2 py-0.5" variant="outline">
                    Activo
                </Badge>
            ) : (
                <Badge className="bg-amber-50 text-amber-700 border-amber-200 rounded-lg text-[11px] font-semibold px-2 py-0.5" variant="outline">
                    Inactivo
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
                            Editar Producto
                        </DropdownMenuItem>
                        <DropdownMenuSeparator className="border-slate-50" />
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
            <Card className="border-slate-100 shadow-sm bg-white rounded-xl overflow-hidden">
                <CardContent className="px-6">
                    <DataTable
                        columns={columns}
                        data={products}
                        emptyMessage="No hay productos registrados en el catálogo."
                    />
                </CardContent>
            </Card>

            <ConfirmDialog
                open={!!deleting}
                onOpenChange={(open) => !open && setDeleting(null)}
                title="¿Remover producto del catálogo?"
                description={`Estás por dar de baja a "${deleting?.name}". Ten en cuenta que esta acción afectará el historial de auditoría y solo procederá si no cuenta con stock vigente en sus lotes.`}
                confirmLabel={processing ? 'Eliminando...' : 'Eliminar Producto'}
                variant="destructive"
                onConfirm={handleDelete}
            />
        </>
    )
}