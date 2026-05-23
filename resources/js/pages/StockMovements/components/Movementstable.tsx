import type { ColumnDef } from '@tanstack/react-table'
import { ArrowDownCircle, ArrowUpCircle, RefreshCw } from 'lucide-react'
import { DataTable } from '@/components/DataTable'
import type { StockMovement } from '@/types'

interface Props {
    movements: StockMovement[]
}

const TYPE_CONFIG: Record<string, { label: string; color: string; icon: 'up' | 'down' | 'adj' }> = {
    entry: { label: 'Ingreso', color: 'text-green-600', icon: 'up' },
    exit: { label: 'Venta', color: 'text-red-600', icon: 'down' },
    transfer: { label: 'Transferencia', color: 'text-blue-600', icon: 'down' },
    loss: { label: 'Merma', color: 'text-orange-600', icon: 'down' },
    expired: { label: 'Baja por vencimiento', color: 'text-red-600', icon: 'down' },
    adjustment: { label: 'Ajuste', color: 'text-gray-600', icon: 'adj' },
}

function TypeIcon({ type }: { type: string }) {
    const config = TYPE_CONFIG[type]

    if (!config) {
        return null
    }

    if (config.icon === 'up') {
        return <ArrowUpCircle className={`h-4 w-4 ${config.color}`} />
    }

    if (config.icon === 'adj') {
        return <RefreshCw className={`h-4 w-4 ${config.color}`} />
    }

    return <ArrowDownCircle className={`h-4 w-4 ${config.color}`} />
}

export function MovementsTable({ movements }: Props) {
    const columns: ColumnDef<StockMovement>[] = [
        {
            accessorKey: 'moved_at',
            header: 'Fecha',
            cell: ({ row }) => (
                <div>
                    <p className="text-sm text-gray-900">
                        {new Date(row.original.moved_at).toLocaleDateString('es-PE')}
                    </p>
                    <p className="text-xs text-gray-400">
                        {new Date(row.original.moved_at).toLocaleTimeString('es-PE', {
                            hour: '2-digit', minute: '2-digit',
                        })}
                    </p>
                </div>
            ),
        },
        {
            id: 'type',
            header: 'Tipo',
            cell: ({ row }) => {
                const config = TYPE_CONFIG[row.original.type]

                return (
                    <div className="flex items-center gap-2">
                        <TypeIcon type={row.original.type} />
                        <span className={`text-sm font-medium ${config?.color ?? 'text-gray-700'}`}>
                            {config?.label ?? row.original.type}
                        </span>
                    </div>
                )
            },
        },
        {
            accessorKey: 'product.name',
            header: 'Producto',
            cell: ({ row }) => (
                <div>
                    <p className="font-medium text-gray-900 text-sm">
                        {row.original.product?.name ?? '—'}
                    </p>
                    <p className="text-xs text-gray-500">
                        Lote: <span className="font-mono">{row.original.batch?.batch_number}</span>
                    </p>
                </div>
            ),
        },
        {
            accessorKey: 'reference',
            header: 'Referencia',
            cell: ({ row }) => (
                <span className="font-mono text-sm text-gray-600">
                    {row.original.reference ?? '—'}
                </span>
            ),
        },
        {
            accessorKey: 'quantity',
            header: 'Cantidad',
            cell: ({ row }) => {
                const qty = row.original.quantity
                const isPositive = qty > 0

                return (
                    <span className={`font-semibold text-sm ${isPositive ? 'text-green-600' : 'text-red-600'}`}>
                        {isPositive ? '+' : ''}{qty}
                    </span>
                )
            },
        },
        {
            id: 'stock',
            header: 'Stock lote',
            cell: ({ row }) => (
                <div className="text-sm text-gray-600">
                    <span>{row.original.stock_before}</span>
                    <span className="mx-1 text-gray-400">→</span>
                    <span className="font-semibold text-gray-900">{row.original.stock_after}</span>
                </div>
            ),
        },
        {
            accessorKey: 'user.name',
            header: 'Usuario',
            cell: ({ row }) => (
                <span className="text-sm text-gray-600">{row.original.user?.name ?? '—'}</span>
            ),
        },
        {
            accessorKey: 'notes',
            header: 'Notas',
            cell: ({ row }) => (
                <span className="text-xs text-gray-500 max-w-xs truncate block">
                    {row.original.notes ?? '—'}
                </span>
            ),
        },
    ]

    return (
        <DataTable
            columns={columns}
            data={movements}
            emptyMessage="No hay movimientos registrados."
        />
    )
}