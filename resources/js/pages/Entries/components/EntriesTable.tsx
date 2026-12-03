"use client"

import { useForm, router } from '@inertiajs/react'
import type { ColumnDef } from '@tanstack/react-table'
import { MoreHorizontal, Eye, CheckCircle, XCircle, FileText } from 'lucide-react'
import { useState } from 'react'
import { ConfirmDialog } from '@/components/ConfirmDialog'
import { DataTable } from '@/components/DataTable'
import { StatusBadge } from '@/components/StatusBadge'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import {
    DropdownMenu, DropdownMenuContent, DropdownMenuItem,
    DropdownMenuSeparator, DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import type { Entry } from '@/types'
import { formatLocalDate } from '@/lib/date'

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
                <span className="font-mono font-bold text-primary tracking-tight">
                    {row.original.entry_number}
                </span>
            ),
        },
        {
            accessorKey: 'laboratory.name',
            header: 'Laboratorio / Proveedor',
            cell: ({ row }) => (
                <span className="text-xs font-bold text-slate-800">{row.original.laboratory?.name ?? '—'}</span>
            ),
        },
        {
            accessorKey: 'invoice_number',
            header: 'Comprobante / Factura',
            cell: ({ row }) => (
                <div className="flex items-center gap-1.5">
                    {row.original.invoice_number ? (
                        <>
                            <FileText className="h-3.5 w-3.5 text-slate-400" />
                            <span className="font-mono font-bold text-xs text-slate-600">
                                {row.original.invoice_number}
                            </span>
                        </>
                    ) : (
                        <span className="text-slate-400 italic text-xs font-medium">— Sin factura —</span>
                    )}
                </div>
            ),
        },
        {
            accessorKey: 'entry_date',
            header: 'Fecha Emisión',
            cell: ({ row }) => (
                <span className="text-xs font-semibold text-slate-600">
                    {formatLocalDate(row.original.entry_date)}
                </span>
            ),
        },
        {
            accessorKey: 'details_count',
            header: 'Ítems',
            cell: ({ row }) => (
                <Badge variant="secondary" className="font-mono font-bold text-xs rounded-md px-2 py-0">
                    {row.original.details_count ?? 0}
                </Badge>
            ),
        },
        {
            accessorKey: 'total_amount',
            header: 'Costo Total',
            cell: ({ row }) => (
                <span className="font-bold text-slate-900 tracking-tight">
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
                            <Button variant="ghost" size="icon" className="h-8 w-8 p-0 rounded-xl hover:bg-slate-100 text-slate-500">
                                <MoreHorizontal className="h-4 w-4" />
                            </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end" className="rounded-xl shadow-xl border-slate-100 min-w-[150px]">
                            <DropdownMenuItem className="text-xs font-medium cursor-pointer" onClick={() => router.get(`/entries/${e.id}`)}>
                                <Eye className="h-3.5 w-3.5 mr-2 text-slate-400" />
                                Ver detalle
                            </DropdownMenuItem>
                            {e.status === 'draft' && (
                                <>
                                    <DropdownMenuSeparator className="border-slate-50" />
                                    <DropdownMenuItem
                                        onClick={() => setConfirming(e)}
                                        className="text-xs font-semibold text-emerald-600 focus:text-emerald-700 focus:bg-emerald-50/50 cursor-pointer"
                                    >
                                        <CheckCircle className="h-3.5 w-3.5 mr-2" />
                                        Confirmar ingreso
                                    </DropdownMenuItem>
                                    <DropdownMenuItem
                                        onClick={() => setCancelling(e)}
                                        className="text-xs font-semibold text-rose-600 focus:text-rose-700 focus:bg-rose-50/50 cursor-pointer"
                                    >
                                        <XCircle className="h-3.5 w-3.5 mr-2" />
                                        Anular ingreso
                                    </DropdownMenuItem>
                                </>
                            )}
                            {e.status === 'confirmed' && (
                                <>
                                    <DropdownMenuSeparator className="border-slate-50" />
                                    <DropdownMenuItem
                                        onClick={() => setCancelling(e)}
                                        className="text-xs font-semibold text-rose-600 focus:text-rose-700 focus:bg-rose-50/50 cursor-pointer"
                                    >
                                        <XCircle className="h-3.5 w-3.5 mr-2" />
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
            {/* Contenedor Unificado Card con el estilo de grilla premium */}
            <Card className="border-slate-100 shadow-sm bg-white rounded-xl overflow-hidden">
                <CardContent className="px-6">
                    <DataTable columns={columns} data={entries} emptyMessage="No hay ingresos registrados en el almacén." />
                </CardContent>
            </Card>

            <ConfirmDialog
                open={!!confirming}
                onOpenChange={(open) => !open && setConfirming(null)}
                title="¿Aprobar e ingresar lote de medicamentos?"
                description={`El ingreso con código de control ${confirming?.entry_number} procesará la carga masiva e incrementará el stock actual en el Kardex central.`}
                confirmLabel={processing ? 'Confirmando...' : 'Confirmar Ingreso'}
                variant="default"
                onConfirm={handleConfirm}
            />

            <ConfirmDialog
                open={!!cancelling}
                onOpenChange={(open) => !open && setCancelling(null)}
                title="¿Anular y revertir orden de ingreso?"
                description={`El documento de ingreso ${cancelling?.entry_number} será revocado de la auditoría comercial. ${cancelling?.status === 'confirmed' ? 'Al estar ya procesado, se restará el stock de los lotes inyectados de forma automática.' : ''}`}
                confirmLabel={processing ? 'Anulando...' : 'Anular Operación'}
                variant="destructive"
                onConfirm={handleCancel}
            />
        </>
    )
}
