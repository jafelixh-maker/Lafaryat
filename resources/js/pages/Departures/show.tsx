"use client"

import { Head, router, useForm } from '@inertiajs/react'
import { ArrowLeft, CheckCircle, XCircle, Printer } from 'lucide-react'
import { useState } from 'react'
import { ConfirmDialog } from '@/components/ConfirmDialog'
import { StatusBadge } from '@/components/StatusBadge'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'

// Subcomponente Modular
import type { Departure, PageProps } from '@/types'
import { DepartureMetaCards } from './components/DepartureMetaCards'
import { formatLocalDate } from '@/lib/date'

interface Props extends PageProps {
    departure: Departure
}

const DEPARTURE_TYPE_LABELS: Record<string, string> = {
    sale: 'Venta directa',
    transfer: 'Transferencia / Despacho',
    loss: 'Merma',
    expired: 'Baja por vencimiento',
}

export default function DepartureShow({ departure }: Props) {
    const [confirming, setConfirming] = useState(false)
    const [cancelling, setCancelling] = useState(false)
    const { patch, processing } = useForm()

    function handleConfirm() {
        patch(`/departures/${departure.id}/confirm`, {
            onSuccess: () => setConfirming(false),
        })
    }

    function handleCancel() {
        patch(`/departures/${departure.id}/cancel`, {
            onSuccess: () => setCancelling(false),
        })
    }

    return (
        <>
            <Head title={`Salida ${departure.departure_number}`} />

            <div className="flex flex-col gap-6 p-8 bg-slate-50/50">

                {/* ── Cabecera Ejecutiva de Auditoría ──────────────── */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-100">
                    <div className="flex items-center gap-4">
                        <Button
                            variant="ghost"
                            size="icon"
                            className="rounded-xl hover:bg-white border border-transparent hover:border-slate-100 shadow-sm"
                            onClick={() => router.get('/departures')}
                        >
                            <ArrowLeft className="h-4 w-4 text-slate-600" />
                        </Button>
                        <div>
                            <div className="flex flex-wrap items-center gap-2.5">
                                <h1 className="text-2xl font-mono font-bold tracking-tight text-slate-900">
                                    {departure.departure_number}
                                </h1>
                                <StatusBadge status={departure.status} />
                                <Badge variant="outline" className="text-[11px] font-semibold bg-white rounded-md text-slate-600 px-2 py-0.5">
                                    {DEPARTURE_TYPE_LABELS[departure.departure_type]}
                                </Badge>
                            </div>
                            <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider mt-1">
                                Emitido el: {' '}
                                <span className="text-slate-600">
                                    {formatLocalDate(departure.departure_date, {
                                        year: 'numeric', month: 'long', day: 'numeric',
                                    })}
                                </span>
                            </p>
                        </div>
                    </div>

                    {/* Acciones del Estado Semántico */}
                    <div className="flex items-center gap-2 self-start sm:self-auto">
                        {departure.status === 'draft' && (
                            <>
                                <Button
                                    variant="outline"
                                    onClick={() => setCancelling(true)}
                                    className="text-rose-600 border-rose-200 hover:bg-rose-50 rounded-xl text-xs font-bold tracking-wide h-9"
                                >
                                    <XCircle className="h-4 w-4 mr-1.5" />
                                    Anular Registro
                                </Button>
                                <Button
                                    onClick={() => setConfirming(true)}
                                    className="bg-primary hover:bg-primary/90 text-primary-foreground text-xs font-bold tracking-wide rounded-xl h-9 shadow-sm"
                                >
                                    <CheckCircle className="h-4 w-4 mr-1.5" />
                                    Confirmar Despacho
                                </Button>
                            </>
                        )}
                        {departure.status === 'confirmed' && (
                            <>
                                <Button variant="outline" size="sm" className="rounded-xl text-xs font-semibold border-slate-200 text-slate-600 h-9">
                                    <Printer className="h-4 w-4 mr-1.5 text-slate-400" />
                                    Imprimir Guía
                                </Button>
                                <Button
                                    variant="outline"
                                    onClick={() => setCancelling(true)}
                                    className="text-rose-600 border-rose-200 hover:bg-rose-50 rounded-xl text-xs font-bold tracking-wide h-9"
                                >
                                    <XCircle className="h-4 w-4 mr-1.5" />
                                    Anular Salida
                                </Button>
                            </>
                        )}
                    </div>
                </div>

                {/* Grid de Metadatos Modulares */}
                <DepartureMetaCards departure={departure} />

                {/* ── Tabla de Detalles Técnicos ──────────────── */}
                <Card className="border-slate-100 shadow-sm bg-white flex gap-0">
                    <CardHeader className=" border-b border-slate-50">
                        <CardTitle className="text-xs font-bold uppercase tracking-wider text-slate-400 p-0">Desglose de Lotes Despachados</CardTitle>
                    </CardHeader>
                    <CardContent className="p-0 px-4">
                        <Table>
                            <TableHeader>
                                <TableRow className="bg-slate-50/50 hover:bg-slate-50/50 text-[11px] font-bold">
                                    <TableHead className="pl-6">Fármaco / Medicamento</TableHead>
                                    <TableHead>Nº Lote</TableHead>
                                    <TableHead>Fecha Vencimiento</TableHead>
                                    <TableHead className="text-center w-28">Cantidad Despachada</TableHead>
                                    <TableHead className="text-right w-32">P. Unitario</TableHead>
                                    <TableHead className="text-right pr-6 w-32">Subtotal</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {(departure.details ?? []).map((detail) => (
                                    <TableRow key={detail.id} className="text-xs border-b border-slate-100/70">
                                        <TableCell className="pl-6">
                                            <p className="font-bold text-slate-800">{detail.product?.name}</p>
                                            <p className="text-[10px] font-semibold text-slate-400 mt-0.5">
                                                {detail.product?.category?.name || 'Categoría general'}
                                            </p>
                                        </TableCell>
                                        <TableCell>
                                            <span className="font-mono font-bold text-primary bg-primary/5 px-2 py-0.5 rounded-md text-[11px]">
                                                {detail.batch?.batch_number}
                                            </span>
                                        </TableCell>
                                        <TableCell className="font-medium text-slate-600">
                                            {detail.batch?.expiration_date
                                                ? new Date(detail.batch.expiration_date).toLocaleDateString('es-PE')
                                                : '—'}
                                        </TableCell>
                                        <TableCell className="text-center font-bold text-slate-900 text-sm">
                                            {detail.quantity} <span className="text-[10px] font-normal text-slate-400">u.</span>
                                        </TableCell>
                                        <TableCell className="text-right font-medium text-slate-600">
                                            S/ {parseFloat(detail.unit_price).toFixed(2)}
                                        </TableCell>
                                        <TableCell className="text-right font-bold text-slate-800 pr-6">
                                            S/ {parseFloat(detail.subtotal).toFixed(2)}
                                        </TableCell>
                                    </TableRow>
                                ))}
                            </TableBody>
                        </Table>

                        {/* Fila de Cierre y Resumen Financiero */}
                        <div className="flex justify-end p-6 bg-slate-50/40 border-t border-slate-100">
                            <div className="text-right space-y-1">
                                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Valor Total de Salida</p>
                                <p className="text-2xl font-black text-slate-900 tracking-tight">
                                    S/ {parseFloat(departure.total_amount).toFixed(2)}
                                </p>
                            </div>
                        </div>
                    </CardContent>
                </Card>
            </div>

            {/* Diálogos de Confirmación Semánticos */}
            <ConfirmDialog
                open={confirming}
                onOpenChange={setConfirming}
                title="¿Aprobar y ejecutar salida de inventario?"
                description="Al confirmar esta acción, el stock físico de los lotes asignados se rebajará formalmente en el Kardex del sistema."
                confirmLabel={processing ? 'Confirmando...' : 'Confirmar Salida'}
                variant="default" // Utiliza bg-primary de manera nativa
                onConfirm={handleConfirm}
            />

            <ConfirmDialog
                open={cancelling}
                onOpenChange={setCancelling}
                title="¿Proceder con la anulación del movimiento?"
                description={`La salida con código estructural ${departure.departure_number} cambiará a estado anulado. ${departure.status === 'confirmed' ? 'Al estar ya confirmada, el sistema realizará la reposición automática del stock hacia sus lotes de origen.' : ''}`}
                confirmLabel={processing ? 'Anulando...' : 'Anular Permanentemente'}
                variant="destructive"
                onConfirm={handleCancel}
            />
        </>
    )
}
