"use client"

import { Head, router, useForm } from '@inertiajs/react'
import { ArrowLeft, CheckCircle, XCircle, Printer, Building2, FileText, User, MessageSquare } from 'lucide-react'
import { useState } from 'react'
import { ConfirmDialog } from '@/components/ConfirmDialog'
import { StatusBadge } from '@/components/StatusBadge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import type { Entry, PageProps } from '@/types'

interface Props extends PageProps {
    entry: Entry
}

export default function EntryShow({ entry }: Props) {
    const [confirming, setConfirming] = useState(false)
    const [cancelling, setCancelling] = useState(false)
    const { patch, processing } = useForm()

    function handleConfirm() {
        patch(`/entries/${entry.id}/confirm`, {
            onSuccess: () => {
                setConfirming(false)
            },
        })
    }

    function handleCancel() {
        patch(`/entries/${entry.id}/cancel`, {
            onSuccess: () => {
                setCancelling(false)
            },
        })
    }

    // Cálculos rápidos de metadatos físicos de la carga
    const totalItems = entry.details?.length ?? 0
    const totalQuantity = entry.details?.reduce((sum, d) => {
        return sum + (parseInt(d.quantity.toString()) || 0)
    }, 0) ?? 0

    return (
        <>
            <Head title={`Ingreso ${entry.entry_number}`} />

            <div className="flex flex-col gap-6 p-8 bg-slate-50/60 h-full ">
                {/* ── Encabezado Principal ── */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-slate-200/80">
                    <div className="flex items-center gap-3">
                        <Button
                            variant="ghost"
                            size="icon"
                            className="rounded-xl h-9 w-9 border border-slate-200/60 bg-white hover:bg-slate-50 text-slate-600 shrink-0"
                            onClick={() => {
                                router.get('/entries')
                            }}
                        >
                            <ArrowLeft className="h-4 w-4" />
                        </Button>
                        <div>
                            <div className="flex items-center gap-3">
                                <h1 className="text-2xl font-bold tracking-tight text-slate-950 font-mono">{entry.entry_number}</h1>
                                <StatusBadge status={entry.status} />
                            </div>
                            <p className="text-xs font-semibold text-slate-400 mt-0.5">
                                Recepción emitida el {new Date(entry.entry_date + 'T00:00:00').toLocaleDateString('es-PE', {
                                    year: 'numeric', month: 'long', day: 'numeric'
                                })}
                            </p>
                        </div>
                    </div>

                    {/* Acciones de Flujo de Trabajo Operativo */}
                    <div className="flex items-center gap-2 shrink-0">
                        {entry.status === 'confirmed' && (
                            <Button
                                variant="outline"
                                size="sm"
                                className="h-9 rounded-xl text-xs font-bold border-slate-200 shadow-sm"
                                onClick={() => {
                                    window.print()
                                }}
                            >
                                <Printer className="h-4 w-4 mr-1.5 text-slate-500" />
                                Imprimir Guía
                            </Button>
                        )}
                        {entry.status === 'draft' && (
                            <>
                                <Button
                                    variant="outline"
                                    size="sm"
                                    onClick={() => {
                                        setCancelling(true)
                                    }}
                                    className="h-9 rounded-xl text-xs font-bold text-rose-600 border-rose-100 hover:bg-rose-50/60 hover:text-rose-700 shadow-sm"
                                >
                                    <XCircle className="h-4 w-4 mr-1.5" />
                                    Anular Ingreso
                                </Button>
                                <Button
                                    size="sm"
                                    onClick={() => {
                                        setConfirming(true)
                                    }}
                                    className="h-9 rounded-xl text-xs font-bold tracking-wide shadow-md bg-primary hover:bg-primary/90 text-primary-foreground"
                                >
                                    <CheckCircle className="h-4 w-4 mr-1.5" />
                                    Confirmar e Inyectar Stock
                                </Button>
                            </>
                        )}
                        {entry.status === 'confirmed' && (
                            <Button
                                variant="outline"
                                size="sm"
                                onClick={() => {
                                    setCancelling(true)
                                }}
                                className="h-9 rounded-xl text-xs font-bold text-rose-600 border-rose-100 hover:bg-rose-50/60 hover:text-rose-700 shadow-sm"
                            >
                                <XCircle className="h-4 w-4 mr-1.5" />
                                Revertir y Anular
                            </Button>
                        )}
                    </div>
                </div>

                {/* ── Fila de Métricas Conectadas ── */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 w-full">
                    <Card className="border-slate-100 shadow-sm bg-white rounded-xl">
                        <CardHeader className=" flex flex-row items-center gap-2 space-y-0">
                            <div className="p-1.5 rounded-lg bg-primary/10 text-primary">
                                <Building2 className="h-4 w-4" />
                            </div>
                            <CardTitle className="text-xs font-bold uppercase tracking-wider text-slate-400">Variedad de Fármacos</CardTitle>
                        </CardHeader>
                        <CardContent>
                            <p className="font-bold text-slate-800 text-sm font-mono">{totalItems} <span className="font-sans font-medium text-xs text-slate-400">ítems</span></p>
                        </CardContent>
                    </Card>

                    <Card className="border-slate-100 shadow-sm bg-white rounded-xl">
                        <CardHeader className=" flex flex-row items-center gap-2 space-y-0">
                            <div className="p-1.5 rounded-lg bg-primary/10 text-primary">
                                <Printer className="h-4 w-4" />
                            </div>
                            <CardTitle className="text-xs font-bold uppercase tracking-wider text-slate-400">Volumen Físico Total</CardTitle>
                        </CardHeader>
                        <CardContent>
                            <p className="font-bold text-slate-800 text-sm font-mono">{totalQuantity} <span className="font-sans font-medium text-xs text-slate-400">unidades</span></p>
                        </CardContent>
                    </Card>

                    <Card className="border-slate-100 shadow-sm bg-white rounded-xl">
                        <CardHeader className=" flex flex-row items-center gap-2 space-y-0">
                            <div className="p-1.5 rounded-lg bg-emerald-50 text-emerald-600">
                                <FileText className="h-4 w-4" />
                            </div>
                            <CardTitle className="text-xs font-bold uppercase tracking-wider text-slate-400">Valor Neto Inversión</CardTitle>
                        </CardHeader>
                        <CardContent>
                            <p className="font-black text-emerald-600 text-sm font-mono">S/ {parseFloat(entry.total_amount).toFixed(2)}</p>
                        </CardContent>
                    </Card>
                </div>

                {/* ── Rejilla de Parámetros Generales de la Auditoría ── */}
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4 w-full">
                    <Card className="border-slate-100 shadow-sm bg-white rounded-xl">
                        <CardHeader>
                            <CardTitle className="text-[10px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1">
                                <Building2 className="h-3.5 w-3.5 text-slate-400" /> Laboratorio / Fabricante
                            </CardTitle>
                        </CardHeader>
                        <CardContent>
                            <p className="text-xs font-bold text-slate-800 truncate">{entry.laboratory?.name}</p>
                        </CardContent>
                    </Card>

                    <Card className="border-slate-100 shadow-sm bg-white rounded-xl">
                        <CardHeader>
                            <CardTitle className="text-[10px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1">
                                <FileText className="h-3.5 w-3.5 text-slate-400" /> Documento / Factura
                            </CardTitle>
                        </CardHeader>
                        <CardContent>
                            <p className="text-xs font-mono font-bold text-slate-800 truncate">
                                {entry.invoice_number ?? <span className="text-slate-300 italic font-sans font-medium">Sin asignar</span>}
                            </p>
                        </CardContent>
                    </Card>

                    <Card className="border-slate-100 shadow-sm bg-white rounded-xl">
                        <CardHeader>
                            <CardTitle className="text-[10px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1">
                                <User className="h-3.5 w-3.5 text-slate-400" /> Operador Responsable
                            </CardTitle>
                        </CardHeader>
                        <CardContent>
                            <p className="text-xs font-bold text-slate-800 truncate">{entry.user?.name ?? 'Sistema'}</p>
                        </CardContent>
                    </Card>

                    <Card className="border-slate-100 shadow-sm bg-white rounded-xl">
                        <CardHeader>
                            <CardTitle className="text-[10px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1">
                                <MessageSquare className="h-3.5 w-3.5 text-slate-400" /> Justificación Interna
                            </CardTitle>
                        </CardHeader>
                        <CardContent>
                            <p className="text-xs font-semibold text-slate-500 truncate" title={entry.notes ?? ''}>
                                {entry.notes ?? <span className="text-slate-300 italic font-medium">Sin glosa registrada</span>}
                            </p>
                        </CardContent>
                    </Card>
                </div>

                {/* ── Tabla de Composición de la Guía de Entrada ── */}
                <Card className="border-slate-100 shadow-sm bg-white rounded-xl overflow-hidden gap-4 h-full!" >
                    <CardHeader className="border-b border-slate-50 bg-slate-50/40 px-6 py-0  flex items-center pb-0!">
                        <CardTitle className="text-xs font-bold uppercase tracking-wider text-slate-400">Composición Física de la Guía</CardTitle>
                    </CardHeader>
                    <CardContent className="px-4 py-0 h-full justify-between! flex flex-col">
                        <Table>
                            <TableHeader className="bg-slate-50/50 text-slate-400 font-bold uppercase text-[10px]">
                                <TableRow>
                                    <TableHead>Fármaco / Especificación</TableHead>
                                    <TableHead>Lote Asignado</TableHead>
                                    <TableHead>Vencimiento</TableHead>
                                    <TableHead className="text-center w-24">Cantidad</TableHead>
                                    <TableHead className="text-right w-32">Costo U.</TableHead>
                                    <TableHead className="text-right w-32">Subtotal</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody className="text-xs font-semibold text-slate-700">
                                {(entry.details ?? []).map((detail) => (
                                    <TableRow key={detail.id} className="hover:bg-slate-50/40 border-b border-slate-100/70">
                                        <TableCell>
                                            <p className="font-bold text-slate-900">{detail.product?.name}</p>
                                            {detail.product?.category && (
                                                <p className="text-[10px] font-medium text-slate-400 mt-0.5">{detail.product.category.name}</p>
                                            )}
                                        </TableCell>
                                        <TableCell>
                                            <span className="font-mono font-bold text-slate-800 bg-slate-50 border border-slate-100 px-1.5 py-0.5 rounded">
                                                {detail.batch?.batch_number ?? '—'}
                                            </span>
                                        </TableCell>
                                        <TableCell className="text-slate-600">
                                            {detail.batch?.expiration_date ? (
                                                new Date(detail.batch.expiration_date + 'T00:00:00').toLocaleDateString('es-PE')
                                            ) : (
                                                <span className="text-slate-300 italic font-normal">S/V</span>
                                            )}
                                        </TableCell>
                                        <TableCell className="text-center font-mono font-bold text-slate-900">
                                            {detail.quantity}
                                        </TableCell>
                                        <TableCell className="text-right font-mono text-slate-600">
                                            S/ {parseFloat(detail.unit_price).toFixed(2)}
                                        </TableCell>
                                        <TableCell className="text-right font-mono font-bold text-slate-900">
                                            S/ {parseFloat(detail.subtotal).toFixed(2)}
                                        </TableCell>
                                    </TableRow>
                                ))}
                            </TableBody>
                        </Table>

                        {/* Bloque de Cierre de Totales Líquidos */}
                        <div className="flex justify-end p-4 pb-0 border-t border-slate-100 bg-slate-50/20">
                            <div className="text-right space-y-0.5">
                                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Total Neto Documento</p>
                                <p className="text-2xl font-black text-slate-950 font-mono tracking-tight">
                                    S/ {parseFloat(entry.total_amount).toFixed(2)}
                                </p>
                            </div>
                        </div>
                    </CardContent>
                </Card>
            </div>

            {/* Confirmar aprobación e inyección */}
            <ConfirmDialog
                open={confirming}
                onOpenChange={setConfirming}
                title="¿Aprobar y consolidar ingreso de stock?"
                description="Al confirmar esta acción, el stock físico de los lotes se consolidará de inmediato en el Kardex central y quedará disponible para distribución y venta."
                confirmLabel={processing ? 'Procesando...' : 'Confirmar Carga'}
                variant="default"
                onConfirm={handleConfirm}
            />

            {/* Confirmar anulación */}
            <ConfirmDialog
                open={cancelling}
                onOpenChange={setCancelling}
                title="¿Revocar e invalidar orden de ingreso?"
                description={`Estás por anular el ingreso administrativo ${entry.entry_number}. Si la orden ya fue confirmada con anterioridad, se procederá a restar el stock correspondiente de los almacenes.`}
                confirmLabel={processing ? 'Anulando...' : 'Anular Operación'}
                variant="destructive"
                onConfirm={handleCancel}
            />
        </>
    )
}