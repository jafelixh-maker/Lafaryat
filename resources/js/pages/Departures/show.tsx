import { Head, router, useForm } from '@inertiajs/react'
import { ArrowLeft, CheckCircle, XCircle, Printer } from 'lucide-react'
import { useState } from 'react'
import { ConfirmDialog } from '@/components/ConfirmDialog'
import { StatusBadge } from '@/components/StatusBadge'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import {
    Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from '@/components/ui/table'
import type { Departure, PageProps } from '@/types'

interface Props extends PageProps {
    departure: Departure
}

const DEPARTURE_TYPE_LABELS: Record<string, string> = {
    sale: 'Venta directa',
    transfer: 'Transferencia / Despacho',
    loss: 'Merma',
    expired: 'Baja por vencimiento',
}

const DOC_TYPE_LABELS: Record<string, string> = {
    dni: 'DNI',
    ruc: 'RUC',
    ce: 'C.E.',
    passport: 'Pasaporte',
    other: 'Otro',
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

            <div className="flex flex-col gap-6 p-6">

                {/* Header */}
                <div className="flex items-center justify-between">
                    <div className="flex items-center gap-4">
                        <Button variant="ghost" size="sm" onClick={() => router.get('/departures')}>
                            <ArrowLeft className="h-4 w-4 mr-1" />
                            Volver
                        </Button>
                        <div>
                            <div className="flex items-center gap-3">
                                <h1 className="text-2xl font-bold text-gray-900">
                                    {departure.departure_number}
                                </h1>
                                <StatusBadge status={departure.status} />
                                <Badge variant="outline" className="text-xs">
                                    {DEPARTURE_TYPE_LABELS[departure.departure_type]}
                                </Badge>
                            </div>
                            <p className="text-sm text-gray-500">
                                {new Date(departure.departure_date + 'T00:00:00').toLocaleDateString('es-PE', {
                                    year: 'numeric', month: 'long', day: 'numeric',
                                })}
                            </p>
                        </div>
                    </div>

                    <div className="flex items-center gap-2">
                        {departure.status === 'draft' && (
                            <>
                                <Button
                                    variant="outline"
                                    onClick={() => setCancelling(true)}
                                    className="text-red-600 border-red-200 hover:bg-red-50"
                                >
                                    <XCircle className="h-4 w-4 mr-2" />
                                    Anular
                                </Button>
                                <Button onClick={() => setConfirming(true)}>
                                    <CheckCircle className="h-4 w-4 mr-2" />
                                    Confirmar salida
                                </Button>
                            </>
                        )}
                        {departure.status === 'confirmed' && (
                            <>
                                <Button variant="outline" size="sm">
                                    <Printer className="h-4 w-4 mr-2" />
                                    Imprimir
                                </Button>
                                <Button
                                    variant="outline"
                                    onClick={() => setCancelling(true)}
                                    className="text-red-600 border-red-200 hover:bg-red-50"
                                >
                                    <XCircle className="h-4 w-4 mr-2" />
                                    Anular
                                </Button>
                            </>
                        )}
                    </div>
                </div>

                {/* Info general */}
                <div className="grid grid-cols-3 gap-4">
                    {departure.customer_name && (
                        <Card>
                            <CardHeader className="pb-2">
                                <CardTitle className="text-sm font-medium text-gray-500">Cliente</CardTitle>
                            </CardHeader>
                            <CardContent>
                                <p className="font-semibold text-gray-900">{departure.customer_name}</p>
                                {departure.customer_document && (
                                    <p className="text-sm text-gray-500">
                                        {DOC_TYPE_LABELS[departure.customer_document_type ?? ''] ?? ''}:{' '}
                                        {departure.customer_document}
                                    </p>
                                )}
                            </CardContent>
                        </Card>
                    )}
                    <Card>
                        <CardHeader className="pb-2">
                            <CardTitle className="text-sm font-medium text-gray-500">
                                Registrado por
                            </CardTitle>
                        </CardHeader>
                        <CardContent>
                            <p className="font-semibold text-gray-900">{departure.user?.name}</p>
                        </CardContent>
                    </Card>
                    <Card>
                        <CardHeader className="pb-2">
                            <CardTitle className="text-sm font-medium text-gray-500">Observaciones</CardTitle>
                        </CardHeader>
                        <CardContent>
                            <p className="text-gray-700">{departure.notes ?? '—'}</p>
                        </CardContent>
                    </Card>
                </div>

                {/* Detalle */}
                <Card>
                    <CardHeader>
                        <CardTitle className="text-base">Detalle de productos</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <Table>
                            <TableHeader>
                                <TableRow className="bg-gray-50">
                                    <TableHead>Producto</TableHead>
                                    <TableHead>Nº Lote</TableHead>
                                    <TableHead>F. Vencimiento</TableHead>
                                    <TableHead className="text-center">Cantidad</TableHead>
                                    <TableHead className="text-right">P. Unitario</TableHead>
                                    <TableHead className="text-right">Subtotal</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {(departure.details ?? []).map((detail) => (
                                    <TableRow key={detail.id}>
                                        <TableCell>
                                            <p className="font-medium text-sm">{detail.product?.name}</p>
                                            <p className="text-xs text-gray-500">
                                                {detail.product?.category?.name}
                                            </p>
                                        </TableCell>
                                        <TableCell className="font-mono text-sm">
                                            {detail.batch?.batch_number}
                                        </TableCell>
                                        <TableCell className="text-sm text-gray-700">
                                            {detail.batch?.expiration_date
                                                ? new Date(detail.batch.expiration_date + 'T00:00:00')
                                                    .toLocaleDateString('es-PE')
                                                : '—'}
                                        </TableCell>
                                        <TableCell className="text-center font-medium">
                                            {detail.quantity}
                                        </TableCell>
                                        <TableCell className="text-right text-sm text-gray-700">
                                            S/ {parseFloat(detail.unit_price).toFixed(2)}
                                        </TableCell>
                                        <TableCell className="text-right font-semibold">
                                            S/ {parseFloat(detail.subtotal).toFixed(2)}
                                        </TableCell>
                                    </TableRow>
                                ))}
                            </TableBody>
                        </Table>

                        <div className="flex justify-end mt-4 pt-4 border-t">
                            <div className="text-right">
                                <p className="text-sm text-gray-500">Total de la salida</p>
                                <p className="text-2xl font-bold text-gray-900">
                                    S/ {parseFloat(departure.total_amount).toFixed(2)}
                                </p>
                            </div>
                        </div>
                    </CardContent>
                </Card>
            </div>

            <ConfirmDialog
                open={confirming}
                onOpenChange={setConfirming}
                title="¿Confirmar salida?"
                description="Al confirmar, el stock de los lotes incluidos será descontado. Esta acción no se puede deshacer directamente."
                confirmLabel={processing ? 'Confirmando...' : 'Confirmar'}
                variant="default"
                onConfirm={handleConfirm}
            />

            <ConfirmDialog
                open={cancelling}
                onOpenChange={setCancelling}
                title="¿Anular salida?"
                description={`La salida ${departure.departure_number} será anulada${departure.status === 'confirmed' ? ' y el stock será repuesto' : ''}.`}
                confirmLabel={processing ? 'Anulando...' : 'Anular'}
                variant="destructive"
                onConfirm={handleCancel}
            />
        </>
    )
}