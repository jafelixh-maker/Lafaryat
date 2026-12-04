"use client"

import type { ColumnDef } from '@tanstack/react-table'
import { ArrowDownCircle, ArrowUpCircle, RefreshCw } from 'lucide-react'
import { DataTable } from '@/components/DataTable'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent } from '@/components/ui/card'
import type { StockMovement } from '@/types'

interface Props {
    movements: StockMovement[]
}

const TYPE_CONFIG: Record<string, { label: string; color: string; bg: string; icon: 'up' | 'down' | 'adj' }> = {
    entry: { label: 'Ingreso', color: 'text-emerald-600', bg: 'bg-emerald-50 text-emerald-700 border-emerald-100', icon: 'up' },
    exit: { label: 'Salida', color: 'text-slate-700', bg: 'bg-slate-100 text-slate-800 border-slate-200', icon: 'down' },
    transfer: { label: 'Transferencia', color: 'text-[#004f7d]', bg: 'bg-primary/10 text-primary border-primary/20', icon: 'down' },
    loss: { label: 'Merma', color: 'text-amber-600', bg: 'bg-amber-50 text-amber-700 border-amber-100', icon: 'down' },
    expired: { label: 'Vencimiento', color: 'text-rose-600', bg: 'bg-rose-50 text-rose-700 border-rose-100', icon: 'down' },
    adjustment: { label: 'Ajuste', color: 'text-slate-500', bg: 'bg-slate-50 text-slate-600 border-slate-200/60', icon: 'adj' },
}

function TypeIcon({ type }: { type: string }) {
    const config = TYPE_CONFIG[type]

    if (!config) {
        return null
    }

    if (config.icon === 'up') {
        return <ArrowUpCircle className="h-4 w-4 text-emerald-500 shrink-0" />
    }

    if (config.icon === 'adj') {
        return <RefreshCw className="h-3.5 w-3.5 text-slate-400 shrink-0" />
    }

    return <ArrowDownCircle className={`h-4 w-4 shrink-0 ${type === 'transfer' ? 'text-primary' : type === 'expired' ? 'text-rose-500' : 'text-slate-500'}`} />
}

export function MovementsTable({ movements }: Props) {
    const columns: ColumnDef<StockMovement>[] = [
        {
            accessorKey: 'moved_at',
            header: 'Fecha / Hora',
            cell: ({ row }) => (
                <div className="space-y-0.5">
                    <p className="text-xs font-bold text-slate-800">
                        {new Date(row.original.moved_at).toLocaleDateString('es-PE')}
                    </p>
                    <p className="text-[10px] font-medium text-slate-400">
                        {new Date(row.original.moved_at).toLocaleTimeString('es-PE', {
                            hour: '2-digit', minute: '2-digit',
                        })}
                    </p>
                </div>
            ),
        },
        {
            id: 'type',
            header: 'Tipo Movimiento',
            cell: ({ row }) => {
                const config = TYPE_CONFIG[row.original.type]

                return (
                    <div className="flex items-center gap-2">
                        <Badge variant="outline" className={`text-[11px] font-semibold rounded-lg px-2 py-0.5 flex items-center gap-1.5 ${config?.bg ?? 'bg-slate-50 text-slate-700'}`}>
                            <TypeIcon type={row.original.type} />
                            {config?.label ?? row.original.type}
                        </Badge>
                    </div>
                )
            },
        },
        {
            accessorKey: 'product.name',
            header: 'Producto',
            cell: ({ row }) => (
                <div className="max-w-[240px]">
                    <p className="font-bold text-slate-800 text-sm truncate">
                        {row.original.product?.name ?? '—'}
                    </p>
                    <p className="text-[11px] text-slate-400 font-medium">
                        Lote: <span className="font-mono font-bold text-slate-500">{row.original.batch?.batch_number ?? 'N/A'}</span>
                    </p>
                </div>
            ),
        },
        {
            accessorKey: 'reference',
            header: 'Referencia',
            cell: ({ row }) => (
                <span className="font-mono font-bold text-xs text-primary bg-primary/5 px-2 py-0.5 rounded-md">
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
                    <span className={`font-bold text-sm tracking-tight ${isPositive ? 'text-emerald-600' : 'text-rose-600'}`}>
                        {isPositive ? '+' : ''}{qty}
                    </span>
                )
            },
        },
        {
            id: 'stock',
            header: 'Evolución Lote',
            cell: ({ row }) => (
                <div className="text-xs text-slate-400 font-medium flex items-center gap-1.5">
                    <span className="font-mono">{row.original.stock_before}</span>
                    <span className="text-slate-300">→</span>
                    <span className="font-mono font-bold text-slate-800 bg-slate-100 px-1.5 py-0.5 rounded">
                        {row.original.stock_after}
                    </span>
                </div>
            ),
        },
        {
            accessorKey: 'user.name',
            header: 'Usuario',
            cell: ({ row }) => (
                <span className="text-xs font-semibold text-slate-600">{row.original.user?.name ?? '—'}</span>
            ),
        },
        {
            accessorKey: 'notes',
            header: 'Notas / Glosa',
            cell: ({ row }) => (
                <span className="text-xs font-medium text-slate-500 max-w-xs truncate block" title={row.original.notes ?? ''}>
                    {row.original.notes ?? '—'}
                </span>
            ),
        },
    ]

    return (
        <Card className="border-slate-100 shadow-sm bg-white rounded-xl overflow-hidden">
            <CardContent className="px-6">
                <DataTable
                    columns={columns}
                    data={movements}
                    emptyMessage="No hay movimientos registrados en el Kardex."
                />
            </CardContent>
        </Card>
    )
}
