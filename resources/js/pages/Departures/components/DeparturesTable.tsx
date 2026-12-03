"use client"

import { useForm, router } from '@inertiajs/react'
import type { ColumnDef } from '@tanstack/react-table'
import { MoreHorizontal, Eye, CheckCircle, XCircle } from 'lucide-react'
import { useState } from 'react'
import { ConfirmDialog } from '@/components/ConfirmDialog'
import { DataTable } from '@/components/DataTable'
import { StatusBadge } from '@/components/StatusBadge'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card' // Importamos Card de Shadcn
import {
    DropdownMenu, DropdownMenuContent, DropdownMenuItem,
    DropdownMenuSeparator, DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import type { Departure } from '@/types'
import { formatLocalDate } from '@/lib/date'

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
                <span className="font-mono font-bold text-primary tracking-tight">
                    {row.original.departure_number}
                </span>
            ),
        },
        {
            id: 'customer',
            header: 'Cliente / Destino',
            cell: ({ row }) => {
                const d = row.original

                if (!d.customer_name && !d.customer_document) {
                    return <span className="text-slate-400 italic text-xs font-medium">— Sin asignar —</span>
                }

                return (
                    <div className="space-y-0.5 max-w-[220px]">
                        <p className="font-semibold text-slate-800 text-sm truncate">{d.customer_name}</p>
                        {d.customer_document && (
                            <p className="text-[11px] font-mono font-bold text-slate-400 uppercase tracking-wider">
                                {d.customer_document_type}: {d.customer_document}
                            </p>
                        )}
                    </div>
                )
            },
        },
        {
            accessorKey: 'departure_type',
            header: 'Tipo de Salida',
            cell: ({ row }) => (
                <Badge variant="outline" className="text-[11px] font-semibold rounded-lg bg-slate-50 border-slate-200 text-slate-700 px-2 py-0.5">
                    {DEPARTURE_TYPE_LABELS[row.original.departure_type] ?? row.original.departure_type}
                </Badge>
            ),
        },
        {
            accessorKey: 'departure_date',
            header: 'Fecha Emisión',
            cell: ({ row }) => (
                <span className="text-xs font-semibold text-slate-600">
                    {formatLocalDate(row.original.departure_date)}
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
            header: 'Total Operación',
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
                const d = row.original

                return (
                    <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="icon" className="h-8 w-8 p-0 rounded-xl hover:bg-slate-100 text-slate-500">
                                <MoreHorizontal className="h-4 w-4" />
                            </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end" className="rounded-xl shadow-xl border-slate-100 min-w-[150px]">
                            <DropdownMenuItem className="text-xs font-medium cursor-pointer" onClick={() => router.get(`/departures/${d.id}`)}>
                                <Eye className="h-3.5 w-3.5 mr-2 text-slate-400" />
                                Ver detalle
                            </DropdownMenuItem>
                            {d.status === 'draft' && (
                                <>
                                    <DropdownMenuSeparator className="border-slate-50" />
                                    <DropdownMenuItem
                                        onClick={() => setConfirming(d)}
                                        className="text-xs font-semibold text-emerald-600 focus:text-emerald-700 focus:bg-emerald-50/50 cursor-pointer"
                                    >
                                        <CheckCircle className="h-3.5 w-3.5 mr-2" />
                                        Confirmar salida
                                    </DropdownMenuItem>
                                    <DropdownMenuItem
                                        onClick={() => setCancelling(d)}
                                        className="text-xs font-semibold text-rose-600 focus:text-rose-700 focus:bg-rose-50/50 cursor-pointer"
                                    >
                                        <XCircle className="h-3.5 w-3.5 mr-2" />
                                        Anular
                                    </DropdownMenuItem>
                                </>
                            )}
                            {d.status === 'confirmed' && (
                                <>
                                    <DropdownMenuSeparator className="border-slate-50" />
                                    <DropdownMenuItem
                                        onClick={() => setCancelling(d)}
                                        className="text-xs font-semibold text-rose-600 focus:text-rose-700 focus:bg-rose-50/50 cursor-pointer"
                                    >
                                        <XCircle className="h-3.5 w-3.5 mr-2" />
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
            {/* Contenedor Unificado para la Tabla con el mismo estilo de los filtros */}
            <Card className="border-slate-100 shadow-sm bg-white rounded-xl overflow-hidden">
                <CardContent className="px-4">
                    <DataTable
                        columns={columns}
                        data={departures}
                        emptyMessage="No hay salidas registradas."
                    />
                </CardContent>
            </Card>

            {/* Diálogos de Confirmación */}
            <ConfirmDialog
                open={!!confirming}
                onOpenChange={(open) => !open && setConfirming(null)}
                title="¿Confirmar despacho de inventario?"
                description={`La salida con código estructural ${confirming?.departure_number} procesará la baja y descontará el stock de todos los lotes asignados.`}
                confirmLabel={processing ? 'Confirmando...' : 'Confirmar'}
                variant="default"
                onConfirm={handleConfirm}
            />

            <ConfirmDialog
                open={!!cancelling}
                onOpenChange={(open) => !open && setCancelling(null)}
                title="¿Anular registro de salida?"
                description={`La salida ${cancelling?.departure_number} será revocada permanentemente. ${cancelling?.status === 'confirmed' ? 'Esta acción repondrá automáticamente el stock de los medicamentos a sus respectivos lotes.' : ''}`}
                confirmLabel={processing ? 'Anulando...' : 'Anular Salida'}
                variant="destructive"
                onConfirm={handleCancel}
            />
        </>
    )
}
