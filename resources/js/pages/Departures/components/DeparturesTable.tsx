import { useForm, router } from '@inertiajs/react'
import type { ColumnDef } from '@tanstack/react-table'
import { MoreHorizontal, Eye, CheckCircle, XCircle } from 'lucide-react'
import { useState } from 'react'
import { ConfirmDialog } from '@/components/ConfirmDialog'
import { DataTable } from '@/components/DataTable'
import { StatusBadge } from '@/components/StatusBadge'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
    DropdownMenu, DropdownMenuContent, DropdownMenuItem,
    DropdownMenuSeparator, DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import type { Departure } from '@/types'

interface Props {
    departures: Departure[]
}

const DEPARTURE_TYPE_LABELS: Record<string, string> = {
    sale: 'Venta',
    transfer: 'Transferencia',
    loss: 'Merma',
    expired: 'Baja por vencimiento',
}

export function DeparturesTable({ departures }: Props) {
    const [confirming, setConfirming] = useState<Departure | null>(null)
    const [cancelling, setCancelling] = useState<Departure | null>(null)
    const { patch, processing } = useForm()

    function handleConfirm() {
        if (!confirming) {
            return
        }

        patch(`/departures/${confirming.id}/confirm`, {
            onSuccess: () => setConfirming(null),
        })
    }

    function handleCancel() {
        if (!cancelling) {
            return
        }

        patch(`/departures/${cancelling.id}/cancel`, {
            onSuccess: () => setCancelling(null),
        })
    }

    const columns: ColumnDef<Departure>[] = [
        {
            accessorKey: 'departure_number',
            header: 'Nº Salida',
            cell: ({ row }) => (
                <span className="font-mono font-semibold text-gray-900">
                    {row.original.departure_number}
                </span>
            ),
        },
        {
            id: 'customer',
            header: 'Cliente',
            cell: ({ row }) => {
                const d = row.original

                if (!d.customer_name && !d.customer_document) {
                    return <span className="text-gray-400 italic text-sm">—</span>
                }

                return (
                    <div>
                        <p className="font-medium text-gray-900 text-sm">{d.customer_name}</p>
                        {d.customer_document && (
                            <p className="text-xs text-gray-500">
                                {d.customer_document_type?.toUpperCase()}: {d.customer_document}
                            </p>
                        )}
                    </div>
                )
            },
        },
        {
            accessorKey: 'departure_type',
            header: 'Tipo',
            cell: ({ row }) => (
                <Badge variant="outline" className="text-xs">
                    {DEPARTURE_TYPE_LABELS[row.original.departure_type] ?? row.original.departure_type}
                </Badge>
            ),
        },
        {
            accessorKey: 'departure_date',
            header: 'Fecha',
            cell: ({ row }) => (
                <span className="text-sm text-gray-700">
                    {new Date(row.original.departure_date + 'T00:00:00').toLocaleDateString('es-PE')}
                </span>
            ),
        },
        {
            accessorKey: 'details_count',
            header: 'Productos',
            cell: ({ row }) => (
                <Badge variant="secondary">{row.original.details_count ?? 0}</Badge>
            ),
        },
        {
            accessorKey: 'total_amount',
            header: 'Total',
            cell: ({ row }) => (
                <span className="font-semibold text-gray-900">
                    S/ {parseFloat(row.original.total_amount).toFixed(2)}
                </span>
            ),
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
                const d = row.original

                return (
                    <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="sm" className="h-8 w-8 p-0">
                                <MoreHorizontal className="h-4 w-4" />
                            </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                            <DropdownMenuItem onClick={() => router.get(`/departures/${d.id}`)}>
                                <Eye className="h-4 w-4 mr-2" />
                                Ver detalle
                            </DropdownMenuItem>
                            {d.status === 'draft' && (
                                <>
                                    <DropdownMenuSeparator />
                                    <DropdownMenuItem
                                        onClick={() => setConfirming(d)}
                                        className="text-green-600 focus:text-green-600"
                                    >
                                        <CheckCircle className="h-4 w-4 mr-2" />
                                        Confirmar salida
                                    </DropdownMenuItem>
                                    <DropdownMenuItem
                                        onClick={() => setCancelling(d)}
                                        className="text-red-600 focus:text-red-600"
                                    >
                                        <XCircle className="h-4 w-4 mr-2" />
                                        Anular
                                    </DropdownMenuItem>
                                </>
                            )}
                            {d.status === 'confirmed' && (
                                <>
                                    <DropdownMenuSeparator />
                                    <DropdownMenuItem
                                        onClick={() => setCancelling(d)}
                                        className="text-red-600 focus:text-red-600"
                                    >
                                        <XCircle className="h-4 w-4 mr-2" />
                                        Anular
                                    </DropdownMenuItem>
                                </>
                            )}
                        </DropdownMenuContent>
                    </DropdownMenu>
                )
            },
        },
    ]

    return (
        <>
            <DataTable
                columns={columns}
                data={departures}
                emptyMessage="No hay salidas registradas."
            />

            <ConfirmDialog
                open={!!confirming}
                onOpenChange={(open) => !open && setConfirming(null)}
                title="¿Confirmar salida?"
                description={`La salida ${confirming?.departure_number} descontará el stock de todos los lotes incluidos.`}
                confirmLabel={processing ? 'Confirmando...' : 'Confirmar'}
                variant="default"
                onConfirm={handleConfirm}
            />

            <ConfirmDialog
                open={!!cancelling}
                onOpenChange={(open) => !open && setCancelling(null)}
                title="¿Anular salida?"
                description={`La salida ${cancelling?.departure_number} será anulada${cancelling?.status === 'confirmed' ? ' y el stock será repuesto' : ''}.`}
                confirmLabel={processing ? 'Anulando...' : 'Anular'}
                variant="destructive"
                onConfirm={handleCancel}
            />
        </>
    )
}