import { Head, router, useForm } from '@inertiajs/react'
import { ArrowLeft, CheckCircle, XCircle, Printer } from 'lucide-react'
import { useState } from 'react'
import { ConfirmDialog } from '@/components/ConfirmDialog'
import { StatusBadge } from '@/components/StatusBadge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import {
    Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from '@/components/ui/table'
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
            onSuccess: () => setConfirming(false),
        })
    }

    function handleCancel() {
        patch(`/entries/${entry.id}/cancel`, {
            onSuccess: () => setCancelling(false),
        })
    }

    return (
        <>
            <Head title={`Ingreso ${entry.entry_number}`} />

            <div className="flex flex-col gap-6 p-6 max-w-5xl mx-auto">
                {/* Header */}
                <div className="flex items-center justify-between">
                    <div className="flex items-center gap-4">
                        <Button variant="ghost" size="sm" onClick={() => router.get('/entries')}>
                            <ArrowLeft className="h-4 w-4 mr-1" />
                            Volver
                        </Button>
                        <div>
                            <div className="flex items-center gap-3">
                                <h1 className="text-2xl font-bold text-gray-900">{entry.entry_number}</h1>
                                <StatusBadge status={entry.status} />
                            </div>
                            <p className="text-sm text-gray-500">
                                {new Date(entry.entry_date).toLocaleDateString('es-PE', {
                                    year: 'numeric', month: 'long', day: 'numeric'
                                })}
                            </p>
                        </div>
                    </div>

                    <div className="flex items-center gap-2">
                        {entry.status === 'draft' && (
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
                                    Confirmar ingreso
                                </Button>
                            </>
                        )}
                        {entry.status === 'confirmed' && (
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
                <div className="grid grid-cols-2 gap-4">
                    <Card>
                        <CardHeader className="pb-2">
                            <CardTitle className="text-sm font-medium text-gray-500">Laboratorio / Proveedor</CardTitle>
                        </CardHeader>
                        <CardContent>
                            <p className="font-semibold text-gray-900">{entry.laboratory?.name}</p>
                        </CardContent>
                    </Card>
                    <Card>
                        <CardHeader className="pb-2">
                            <CardTitle className="text-sm font-medium text-gray-500">Nº de Factura</CardTitle>
                        </CardHeader>
                        <CardContent>
                            <p className="font-semibold text-gray-900">{entry.invoice_number ?? '—'}</p>
                        </CardContent>
                    </Card>
                    <Card>
                        <CardHeader className="pb-2">
                            <CardTitle className="text-sm font-medium text-gray-500">Registrado por</CardTitle>
                        </CardHeader>
                        <CardContent>
                            <p className="font-semibold text-gray-900">{entry.user?.name}</p>
                        </CardContent>
                    </Card>
                    <Card>
                        <CardHeader className="pb-2">
                            <CardTitle className="text-sm font-medium text-gray-500">Observaciones</CardTitle>
                        </CardHeader>
                        <CardContent>
                            <p className="text-gray-700">{entry.notes ?? '—'}</p>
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
                                {(entry.details ?? []).map((detail) => (
                                    <TableRow key={detail.id}>
                                        <TableCell>
                                            <p className="font-medium text-sm">{detail.product?.name}</p>
                                            <p className="text-xs text-gray-500">{detail.product?.category?.name}</p>
                                        </TableCell>
                                        <TableCell className="font-mono text-sm">
                                            {detail.batch?.batch_number}
                                        </TableCell>
                                        <TableCell className="text-sm text-gray-700">
                                            {detail.batch?.expiration_date
                                                ? new Date(detail.batch.expiration_date).toLocaleDateString('es-PE')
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
                                <p className="text-sm text-gray-500">Total del ingreso</p>
                                <p className="text-2xl font-bold text-gray-900">
                                    S/ {parseFloat(entry.total_amount).toFixed(2)}
                                </p>
                            </div>
                        </div>
                    </CardContent>
                </Card>
            </div>

            <ConfirmDialog
                open={confirming}
                onOpenChange={setConfirming}
                title="¿Confirmar ingreso?"
                description="Al confirmar, el stock de todos los lotes incluidos será actualizado. Esta acción no se puede deshacer directamente."
                confirmLabel={processing ? 'Confirmando...' : 'Confirmar'}
                variant="default"
                onConfirm={handleConfirm}
            />

            <ConfirmDialog
                open={cancelling}
                onOpenChange={setCancelling}
                title="¿Anular ingreso?"
                description={`El ingreso ${entry.entry_number} será anulado${entry.status === 'confirmed' ? ' y el stock será revertido' : ''}. Esta acción no se puede deshacer.`}
                confirmLabel={processing ? 'Anulando...' : 'Anular'}
                variant="destructive"
                onConfirm={handleCancel}
            />
        </>
    )
}