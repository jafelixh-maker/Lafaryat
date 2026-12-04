"use client"

import { useForm } from '@inertiajs/react'
import type { ColumnDef } from '@tanstack/react-table'
import { Ban, Layers } from 'lucide-react'
import { useState } from 'react'
import { ConfirmDialog } from '@/components/ConfirmDialog'
import { DataTable } from '@/components/DataTable'
import { StatusBadge } from '@/components/StatusBadge'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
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
            return { label: `Venció hace ${Math.abs(days)}d`, color: 'text-rose-600 bg-rose-50 border-rose-100' }
        }

        if (days <= 30) {
            return { label: `Vence en ${days}d`, color: 'text-rose-500 bg-rose-50/50 border-rose-100/60' }
        }

        if (days <= 60) {
            return { label: `Vence en ${days}d`, color: 'text-amber-600 bg-amber-50 border-amber-100' }
        }

        return { label: `Vence en ${days}d`, color: 'text-slate-400 bg-slate-50 border-slate-100' }
    }

    const columns: ColumnDef<Batch>[] = [
        {
            accessorKey: 'batch_number',
            header: 'Nº Lote',
            cell: ({ row }) => (
                <div className="flex items-center gap-2">
                    <span className="font-mono font-bold text-slate-900 tracking-tight text-sm">
                        {row.original.batch_number}
                    </span>
                </div>
            ),
        },
        {
            accessorKey: 'product.name',
            header: 'Fármaco / Medicamento',
            cell: ({ row }) => (
                <div className="min-w-[260px] whitespace-normal">
                    <p className="font-semibold text-slate-800 text-sm leading-snug">{row.original.product?.name ?? '—'}</p>
                    <p className="text-xs text-slate-500">{row.original.product?.laboratory?.name}</p>
                </div>
            ),
        },
        {
            accessorKey: 'expiration_date',
            header: 'Vencimiento Operativo',
            cell: ({ row }) => {
                if (!row.original.expiration_date) {
                    return <span className="text-xs font-semibold text-slate-500">Sin fecha registrada</span>
                }

                const { label, color } = getDaysInfo(row.original.expiration_date)

                return (
                    <div className="flex gap-4">
                        <p className="text-xs font-bold text-slate-800">
                            {new Date(row.original.expiration_date).toLocaleDateString('es-PE')}
                        </p>
                        <span className={`inline-flex items-center text-[10px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded border ${color}`}>
                            {label}
                        </span>
                    </div>
                )
            },
        },
        {
            accessorKey: 'current_quantity',
            header: 'Nivel de Existencias',
            cell: ({ row }) => {
                const b = row.original
                const pct = b.initial_quantity > 0
                    ? Math.round((b.current_quantity / b.initial_quantity) * 100)
                    : 0

                return (
                    <div className="space-y-1.5 min-w-[100px]">
                        <div className="flex items-baseline text-xs font-medium">
                            <span className={`font-bold font-mono text-sm ${b.current_quantity === 0 ? 'text-rose-600' : 'text-slate-900'}`}>
                                {b.current_quantity}
                            </span>
                            <span className="text-slate-400 font-medium ml-1">/ {b.initial_quantity} u.</span>
                        </div>
                        {/* Barra de progreso fluida estilo Shadcn UI */}
                        <div className="w-24 h-1.5 bg-slate-100 rounded-full overflow-hidden border border-slate-200/40">
                            <div
                                className={`h-full rounded-full transition-all duration-500 ${pct > 50 ? 'bg-emerald-500' : pct > 20 ? 'bg-amber-500' : 'bg-rose-500'
                                    }`}
                                style={{ width: `${Math.min(pct, 100)}%` }}
                            />
                        </div>
                    </div>
                )
            },
        },
        {
            accessorKey: 'status',
            header: 'Estado Guía',
            cell: ({ row }) => <StatusBadge className='w-20' status={row.original.status} />,
        },
        {
            id: 'actions',
            header: '',
            cell: ({ row }) => {
                if (row.original.status !== 'active') {
                    return (
                        <div className="flex w-full justify-center items-center gap-2">
                            <span className="text-xs font-medium text-slate-400 italic">
                                Sin acciones disp.
                            </span>
                        </div>
                    )
                }

                return (
                    <div className="flex w-full justify-center items-center gap-2">
                        <Button
                            variant="ghost"
                            size="sm"
                            className="h-8 text-amber-600 hover:text-amber-700 hover:bg-amber-50 border border-transparent hover:border-amber-100 rounded-xl text-xs font-bold tracking-wide gap-1.5 transition-all"
                            onClick={() => setRecalling(row.original)}
                        >
                            <Ban className="h-3.5 w-3.5" />
                            Retirar Lote
                        </Button>
                    </div>
                )
            },
        },
    ]

    return (
        <>
            <Card className="border-slate-100 shadow-sm bg-white rounded-xl overflow-hidden">
                <CardContent className="px-6">
                    <DataTable
                        columns={columns}
                        data={batches}
                        emptyMessage="No hay lotes registrados. Se crean automáticamente al confirmar ingresos."
                    />
                </CardContent>
            </Card>

            <ConfirmDialog
                open={!!recalling}
                onOpenChange={(open) => !open && setRecalling(null)}
                title="¿Decretar retiro de lote del mercado?"
                description={`El lote clínico "${recalling?.batch_number}" será marcado bajo estado de cuarentena/retiro. Esta acción de auditoría congelará las existencias e impedirá su despacho en cualquier tipo de salida.`}
                confirmLabel={processing ? 'Inmovilizando...' : 'Retirar de Circulación'}
                variant="destructive"
                onConfirm={handleRecall}
            />
        </>
    )
}