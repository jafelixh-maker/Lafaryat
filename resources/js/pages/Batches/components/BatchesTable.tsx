import { useForm } from '@inertiajs/react'
import type { ColumnDef } from '@tanstack/react-table'
import { Ban } from 'lucide-react'
import { useState } from 'react'
import { ConfirmDialog } from '@/components/ConfirmDialog'
import { DataTable } from '@/components/DataTable'
import { StatusBadge } from '@/components/StatusBadge'
import { Button } from '@/components/ui/button'
import type { Batch } from '@/types'

interface Props {
    batches: Batch[]
}

export function BatchesTable({ batches }: Props) {
    const [recalling, setRecalling] = useState<Batch | null>(null)
    const { patch, processing } = useForm()

    function handleRecall() {
        if (!recalling) {
            return
        }

        patch(`/batches/${recalling.id}/recall`, {
            onSuccess: () => setRecalling(null),
        })
    }

    function getDaysInfo(expirationDate: string) {
        const days = Math.ceil(
            (new Date(expirationDate).getTime() - new Date().getTime()) / (1000 * 60 * 60 * 24)
        )

        if (days < 0) {
            return { label: `Venció hace ${Math.abs(days)}d`, color: 'text-red-600' }
        }

        if (days <= 30) {
            return { label: `Vence en ${days}d`, color: 'text-red-500' }
        }

        if (days <= 60) {
            return { label: `Vence en ${days}d`, color: 'text-amber-500' }
        }

        return { label: `Vence en ${days}d`, color: 'text-gray-400' }
    }

    const columns: ColumnDef<Batch>[] = [
        {
            accessorKey: 'batch_number',
            header: 'Nº Lote',
            cell: ({ row }) => (
                <span className="font-mono font-medium text-gray-900">
                    {row.original.batch_number}
                </span>
            ),
        },
        {
            accessorKey: 'product.name',
            header: 'Producto',
            cell: ({ row }) => (
                <div>
                    <p className="font-medium text-gray-900">{row.original.product?.name ?? '—'}</p>
                    <p className="text-xs text-gray-500">{row.original.product?.laboratory?.name}</p>
                </div>
            ),
        },
        {
            accessorKey: 'expiration_date',
            header: 'Vencimiento',
            cell: ({ row }) => {
                const { label, color } = getDaysInfo(row.original.expiration_date)

                return (
                    <div>
                        <p className="text-sm text-gray-900">
                            {new Date(row.original.expiration_date).toLocaleDateString('es-PE')}
                        </p>
                        <p className={`text-xs font-medium ${color}`}>{label}</p>
                    </div>
                )
            },
        },
        {
            accessorKey: 'current_quantity',
            header: 'Stock actual',
            cell: ({ row }) => {
                const b = row.original
                const pct = b.initial_quantity > 0
                    ? Math.round((b.current_quantity / b.initial_quantity) * 100)
                    : 0

                return (
                    <div>
                        <span className={`font-semibold text-sm ${b.current_quantity === 0 ? 'text-red-600' : 'text-gray-900'}`}>
                            {b.current_quantity}
                        </span>
                        <span className="text-xs text-gray-400 ml-1">/ {b.initial_quantity}</span>
                        <div className="w-20 h-1.5 bg-gray-200 rounded-full mt-1">
                            <div
                                className={`h-1.5 rounded-full transition-all ${pct > 50 ? 'bg-green-500' : pct > 20 ? 'bg-amber-500' : 'bg-red-500'
                                    }`}
                                style={{ width: `${pct}%` }}
                            />
                        </div>
                    </div>
                )
            },
        },
        {
            accessorKey: 'status',
            header: 'Estado',
            cell: ({ row }) => <StatusBadge status={row.original.status} />,
        },
        {
            id: 'actions',
            header: '',
            cell: ({ row }) => {
                if (row.original.status !== 'active') {
                    return null
                }

                return (
                    <Button
                        variant="ghost"
                        size="sm"
                        className="h-8 text-orange-600 hover:text-orange-700 hover:bg-orange-50 text-xs gap-1.5"
                        onClick={() => setRecalling(row.original)}
                    >
                        <Ban className="h-3.5 w-3.5" />
                        Retirar
                    </Button>
                )
            },
        },
    ]

    return (
        <>
            <DataTable
                columns={columns}
                data={batches}
                emptyMessage="No hay lotes registrados. Se crean automáticamente al confirmar ingresos."
            />
            <ConfirmDialog
                open={!!recalling}
                onOpenChange={(open) => !open && setRecalling(null)}
                title="¿Marcar lote como retirado?"
                description={`El lote "${recalling?.batch_number}" será marcado como retirado del mercado y no podrá usarse en nuevas salidas.`}
                confirmLabel={processing ? 'Procesando...' : 'Marcar como retirado'}
                variant="destructive"
                onConfirm={handleRecall}
            />
        </>
    )
}