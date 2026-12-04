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
            header: 'Producto',
            cell: ({ row }) => {
                const p = row.original
                const isLow = p.min_stock > 0 && p.current_stock <= p.min_stock

                return (
                    <div className="flex items-center gap-3">
                        <div className="min-w-0">
                            <div className="flex items-center gap-2">
                                <span className="text-[15px] font-semibold text-slate-900">{p.name}</span>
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
                            <p className="text-xs text-slate-500">
                                {p.sku && <>Cód. {p.sku}</>}
                                {p.barcode && <span className="ml-2 font-mono tracking-wide text-slate-400">▮ {p.barcode}</span>}
                            </p>
                        </div>
                    </div>
                )
            },
        },
        {
            accessorKey: 'laboratory.name',
            header: 'Laboratorio',
            cell: ({ row }) => (
                <span className="text-sm font-medium text-slate-700">{row.original.laboratory?.name ?? '—'}</span>
            ),
        },
        {
            accessorKey: 'category.name',
            header: 'Categoría',
            cell: ({ row }) => (
                <span className="inline-block rounded-md bg-[#004f7d]/10 px-2.5 py-1 text-[13px] font-semibold text-[#004f7d] dark:bg-sky-400/15 dark:text-sky-200">
                    {row.original.category?.name ?? '—'}
                </span>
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
                    <span className={`inline-flex min-w-[3.5rem] items-center justify-center rounded-md px-2.5 py-1 text-base font-bold tabular-nums ${isOut
                        ? 'bg-rose-100 text-rose-700 dark:bg-rose-500/20 dark:text-rose-200'
                        : isLow ? 'bg-amber-100 text-amber-800 dark:bg-amber-500/20 dark:text-amber-200' : 'bg-emerald-50 text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-200'}`}>
                        {isOut ? 'Sin stock' : p.current_stock}
                    </span>
                )
            },
        },
        {
            accessorKey: 'sale_price',
            header: 'Precio Venta',
            cell: ({ row }) => (
                <span className="text-[15px] font-semibold tabular-nums text-slate-900">
                    S/ {parseFloat(row.original.sale_price).toFixed(2)}
                </span>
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