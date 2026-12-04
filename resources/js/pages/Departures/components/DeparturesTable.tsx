"use client"

import { useForm, router } from '@inertiajs/react'
import type { ColumnDef } from '@tanstack/react-table'
import { Eye, CheckCircle, XCircle } from 'lucide-react'
import { useState } from 'react'
import { ConfirmDialog } from '@/components/ConfirmDialog'
import { DataTable } from '@/components/DataTable'
import { StatusBadge } from '@/components/StatusBadge'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import type { Departure } from '@/types'
import { formatLocalDate } from '@/lib/date'

interface Props {
    departures: Departure[]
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
            header: 'Cliente',
            cell: ({ row }) => {
                const d = row.original

                if (!d.customer_name && !d.customer_document) {
                    return <span className="text-slate-400 italic text-xs font-medium">— Sin asignar —</span>
                }

                // Nombre completo: se ajusta en varias líneas en vez de cortarse
                return (
                    <div className="min-w-[220px] max-w-[420px] space-y-0.5 whitespace-normal">
                        <p className="break-words text-sm font-semibold leading-snug text-slate-800">{d.customer_name}</p>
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

                // Acciones visibles como botones (sin menú desplegable)
                return (
                    <div className="flex items-center justify-end gap-1.5">
                        <Button
                            size="sm"
                            variant="outline"
                            className="h-8 rounded-lg border-[#004f7d]/25 text-xs font-semibold text-[#004f7d] hover:bg-[#004f7d] hover:text-white"
                            onClick={() => router.get(`/departures/${d.id}`)}
                        >
                            <Eye className="mr-1.5 h-3.5 w-3.5" />
                            Ver detalle
                        </Button>
                        {d.status === 'draft' && (
                            <Button
                                size="sm"
                                variant="outline"
                                className="h-8 rounded-lg border-emerald-200 text-xs font-semibold text-emerald-700 hover:bg-emerald-600 hover:text-white"
                                onClick={() => setConfirming(d)}
                            >
                                <CheckCircle className="mr-1.5 h-3.5 w-3.5" />
                                Confirmar
                            </Button>
                        )}
                        {(d.status === 'draft' || d.status === 'confirmed') && (
                            <Button
                                size="icon"
                                variant="ghost"
                                className="h-8 w-8 rounded-lg text-rose-500 hover:bg-rose-50 hover:text-rose-700"
                                onClick={() => setCancelling(d)}
                                title="Anular salida"
                            >
                                <XCircle className="h-4 w-4" />
                            </Button>
                        )}
                    </div>
                )
            },
        },
    ]

    return (
        <>
            {/* Contenedor Unificado para la Tabla con el mismo estilo de los filtros */}
            <Card className="bg-white rounded-xl overflow-hidden">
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
                description={`La salida ${cancelling?.departure_number} será revocada permanentemente. ${cancelling?.status === 'confirmed' ? 'Esta acción repondrá automáticamente el stock de los productos a sus respectivos lotes.' : ''}`}
                confirmLabel={processing ? 'Anulando...' : 'Anular Salida'}
                variant="destructive"
                onConfirm={handleCancel}
            />
        </>
    )
}
