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
import type { Entry } from '@/types'

interface Props {
    entries: Entry[]
}

export function EntriesTable({ entries }: Props) {
    const [confirming, setConfirming] = useState<Entry | null>(null)
    const [cancelling, setCancelling] = useState<Entry | null>(null)
    const { patch, processing } = useForm()

    function handleConfirm() {
        if (!confirming) {
            return
        }

        patch(`/entries/${confirming.id}/confirm`, {
            onSuccess: () => setConfirming(null),
        })
    }

    function handleCancel() {
        if (!cancelling) {
            return
        }

        patch(`/entries/${cancelling.id}/cancel`, {
            onSuccess: () => setCancelling(null),
        })
    }

    const columns: ColumnDef<Entry>[] = [
        {
            accessorKey: 'entry_number',
            header: 'Nº Ingreso',
            cell: ({ row }) => (
                <span className="font-mono font-semibold text-gray-900">
                    {row.original.entry_number}
                </span>
            ),
        },
        {
            accessorKey: 'laboratory.name',
            header: 'Laboratorio',
            cell: ({ row }) => (
                <span className="text-gray-700">{row.original.laboratory?.name ?? '—'}</span>
            ),
        },
        {
            accessorKey: 'invoice_number',
            header: 'Factura',
            cell: ({ row }) => (
                <span className="text-gray-600 text-sm">
                    {row.original.invoice_number ?? <span className="text-gray-400 italic">—</span>}
                </span>
            ),
        },
        {
            accessorKey: 'entry_date',
            header: 'Fecha',
            cell: ({ row }) => (
                <span className="text-sm text-gray-700">
                    {new Date(row.original.entry_date).toLocaleDateString('es-PE')}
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
                const e = row.original

                return (
                    <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="sm" className="h-8 w-8 p-0">
                                <MoreHorizontal className="h-4 w-4" />
                            </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                            <DropdownMenuItem onClick={() => router.get(`/entries/${e.id}`)}>
                                <Eye className="h-4 w-4 mr-2" />
                                Ver detalle
                            </DropdownMenuItem>
                            {e.status === 'draft' && (
                                <>
                                    <DropdownMenuSeparator />
                                    <DropdownMenuItem
                                        onClick={() => setConfirming(e)}
                                        className="text-green-600 focus:text-green-600"
                                    >
                                        <CheckCircle className="h-4 w-4 mr-2" />
                                        Confirmar ingreso
                                    </DropdownMenuItem>
                                    <DropdownMenuItem
                                        onClick={() => setCancelling(e)}
                                        className="text-red-600 focus:text-red-600"
                                    >
                                        <XCircle className="h-4 w-4 mr-2" />
                                        Anular ingreso
                                    </DropdownMenuItem>
                                </>
                            )}
                            {e.status === 'confirmed' && (
                                <>
                                    <DropdownMenuSeparator />
                                    <DropdownMenuItem
                                        onClick={() => setCancelling(e)}
                                        className="text-red-600 focus:text-red-600"
                                    >
                                        <XCircle className="h-4 w-4 mr-2" />
                                        Anular ingreso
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
            <DataTable columns={columns} data={entries} emptyMessage="No hay ingresos registrados." />

            <ConfirmDialog
                open={!!confirming}
                onOpenChange={(open) => !open && setConfirming(null)}
                title="¿Confirmar ingreso?"
                description={`El ingreso ${confirming?.entry_number} actualizará el stock de todos los lotes incluidos. Esta acción no se puede deshacer directamente.`}
                confirmLabel={processing ? 'Confirmando...' : 'Confirmar'}
                variant="default"
                onConfirm={handleConfirm}
            />

            <ConfirmDialog
                open={!!cancelling}
                onOpenChange={(open) => !open && setCancelling(null)}
                title="¿Anular ingreso?"
                description={`El ingreso ${cancelling?.entry_number} será anulado${cancelling?.status === 'confirmed' ? ' y el stock será revertido' : ''}. Esta acción no se puede deshacer.`}
                confirmLabel={processing ? 'Anulando...' : 'Anular'}
                variant="destructive"
                onConfirm={handleCancel}
            />
        </>
    )
}