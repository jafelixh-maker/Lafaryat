import { useForm } from '@inertiajs/react'
import type { ColumnDef } from '@tanstack/react-table'
import { MoreHorizontal, Pencil, Trash2, AlertTriangle } from 'lucide-react'
import { useState } from 'react'
import { ConfirmDialog } from '@/components/ConfirmDialog'
import { DataTable } from '@/components/DataTable'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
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
                    <div>
                        <div className="flex items-center gap-2">
                            <span className="font-medium text-gray-900">{p.name}</span>
                            {isLow && (
                                <TooltipProvider>
                                    <Tooltip>
                                        <TooltipTrigger>
                                            <AlertTriangle className="h-4 w-4 text-amber-500" />
                                        </TooltipTrigger>
                                        <TooltipContent>Stock por debajo del mínimo</TooltipContent>
                                    </Tooltip>
                                </TooltipProvider>
                            )}
                        </div>
                        {p.sku && <p className="text-xs text-gray-500">SKU: {p.sku}</p>}
                        {p.active_ingredient && (
                            <p className="text-xs text-gray-400 italic">{p.active_ingredient}</p>
                        )}
                    </div>
                )
            },
        },
        {
            accessorKey: 'laboratory.name',
            header: 'Laboratorio',
            cell: ({ row }) => (
                <span className="text-sm text-gray-700">{row.original.laboratory?.name ?? '—'}</span>
            ),
        },
        {
            accessorKey: 'category.name',
            header: 'Categoría',
            cell: ({ row }) => (
                <Badge variant="secondary" className="text-xs">
                    {row.original.category?.name ?? '—'}
                </Badge>
            ),
        },
        {
            accessorKey: 'current_stock',
            header: 'Stock',
            cell: ({ row }) => {
                const p = row.original
                const isOut = p.current_stock <= 0
                const isLow = p.min_stock > 0 && p.current_stock <= p.min_stock

                return (
                    <div>
                        <span className={`font-semibold text-sm ${isOut ? 'text-red-600' : isLow ? 'text-amber-600' : 'text-gray-900'}`}>
                            {p.current_stock}
                        </span>
                        <span className="text-xs text-gray-400 ml-1">/ mín {p.min_stock}</span>
                    </div>
                )
            },
        },
        {
            accessorKey: 'sale_price',
            header: 'P. Venta',
            cell: ({ row }) => (
                <span className="font-medium text-gray-900">
                    S/ {parseFloat(row.original.sale_price).toFixed(2)}
                </span>
            ),
        },
        {
            accessorKey: 'requires_prescription',
            header: 'Receta',
            cell: ({ row }) => row.original.requires_prescription
                ? <Badge variant="outline" className="bg-blue-50 text-blue-700 border-blue-200 text-xs">Sí</Badge>
                : <span className="text-gray-400 text-xs">No</span>,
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
                        <DropdownMenuSeparator />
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
                data={products}
                emptyMessage="No hay productos registrados."
            />
            <ConfirmDialog
                open={!!deleting}
                onOpenChange={(open) => !open && setDeleting(null)}
                title="¿Eliminar producto?"
                description={`Estás a punto de eliminar "${deleting?.name}". Solo es posible si no tiene lotes con stock activo.`}
                confirmLabel={processing ? 'Eliminando...' : 'Eliminar'}
                onConfirm={handleDelete}
            />
        </>
    )
}