"use client"

import { User, FileText, Landmark } from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import type { Departure } from '@/types'

const DOC_TYPE_LABELS: Record<string, string> = {
    dni: 'DNI',
    ruc: 'RUC',
    ce: 'C.E.',
    passport: 'Pasaporte',
    other: 'Otro',
}

interface Props {
    departure: Departure
}

export function DepartureMetaCards({ departure }: Props) {
    return (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {/* Tarjeta de Cliente o Destino */}
            <Card className="border-slate-100 shadow-sm bg-white">
                <CardHeader className="pb-2 flex flex-row items-center gap-2 space-y-0">
                    <div className="p-1.5 rounded-lg bg-primary/10 text-primary">
                        <Landmark className="h-4 w-4" />
                    </div>
                    <CardTitle className="text-xs font-bold uppercase tracking-wider text-slate-400">Cliente / Destino</CardTitle>
                </CardHeader>
                <CardContent>
                    {departure.customer_name ? (
                        <div className="space-y-0.5">
                            <p className="font-bold text-slate-800 text-sm">{departure.customer_name}</p>
                            {departure.customer_document && (
                                <p className="text-xs font-mono font-semibold text-slate-400">
                                    {DOC_TYPE_LABELS[departure.customer_document_type ?? ''] ?? 'Doc'}: {departure.customer_document}
                                </p>
                            )}
                        </div>
                    ) : (
                        <p className="text-xs italic font-medium text-slate-400 py-1">— Interno sin asignar —</p>
                    )}
                </CardContent>
            </Card>

            {/* Tarjeta de Responsable */}
            <Card className="border-slate-100 shadow-sm bg-white">
                <CardHeader className="pb-2 flex flex-row items-center gap-2 space-y-0">
                    <div className="p-1.5 rounded-lg bg-primary/10 text-primary">
                        <User className="h-4 w-4" />
                    </div>
                    <CardTitle className="text-xs font-bold uppercase tracking-wider text-slate-400">Registrado Por</CardTitle>
                </CardHeader>
                <CardContent>
                    <p className="font-bold text-slate-800 text-sm">{departure.user?.name || 'Sistema'}</p>
                    <p className="text-[11px] font-semibold text-slate-400 mt-0.5">Operador de Inventario</p>
                </CardContent>
            </Card>

            {/* Tarjeta de Observaciones */}
            <Card className="border-slate-100 shadow-sm bg-white">
                <CardHeader className="pb-2 flex flex-row items-center gap-2 space-y-0">
                    <div className="p-1.5 rounded-lg bg-primary/10 text-primary">
                        <FileText className="h-4 w-4" />
                    </div>
                    <CardTitle className="text-xs font-bold uppercase tracking-wider text-slate-400">Observaciones</CardTitle>
                </CardHeader>
                <CardContent>
                    <p className="text-xs font-medium text-slate-600 line-clamp-2 leading-relaxed">
                        {departure.notes ?? 'Sin observaciones registradas en este movimiento.'}
                    </p>
                </CardContent>
            </Card>
        </div>
    )
}