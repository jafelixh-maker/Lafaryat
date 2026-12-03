"use client"

import { Calendar, Layers, User, FileText } from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'

const DOC_TYPES = [
    { value: 'dni', label: 'DNI' },
    { value: 'ruc', label: 'RUC' },
    { value: 'ce', label: 'CE' },
    { value: 'passport', label: 'Pasaporte' },
    { value: 'other', label: 'Otro' },
]

const DEPARTURE_TYPES = [
    { value: 'sale', label: 'Venta directa' },
    { value: 'transfer', label: 'Transferencia / Despacho' },
    { value: 'loss', label: 'Merma' },
    { value: 'expired', label: 'Baja por vencimiento' },
]

interface Props {
    form: {
        departure_type: string
        departure_date: string
        customer_document_type: string
        customer_document: string
        customer_name: string
        notes: string
    }
    setForm: React.Dispatch<React.SetStateAction<any>>
    errors: Record<string, string>
}

export function DepartureParams({ form, setForm, errors }: Props) {
    const isSale = form.departure_type === 'sale'

    return (
        <Card className="border-slate-100 spacey shadow-sm bg-white">
            <CardHeader className="border-b flex border-slate-200">
                <CardTitle className="text-xs font-bold uppercase tracking-wider text-slate-400">Parámetros Operativos</CardTitle>
            </CardHeader>

            <CardContent className="space-y-2">
                <div className="p-4 bg-slate-50/60 border border-slate-100 rounded-xl space-y-3 animate-fadeIn grid-cols-2 grid gap-4">
                    <div className="space-y-1.5">
                        <Label className="text-xs text-slate-500 flex items-center gap-1">
                            <Calendar className="h-3.5 w-3.5" /> Fecha
                        </Label>
                        <Input
                            type="date"
                            className="h-9 border-slate-200 rounded-lg text-xs font-medium"
                            value={form.departure_date}
                            onChange={(e) => setForm({ ...form, departure_date: e.target.value })}
                        />
                    </div>
                    <div className="space-y-1.5">
                        <Label className="text-xs text-slate-500 flex items-center gap-1">
                            <Layers className="h-3.5 w-3.5" /> Tipo Mov.
                        </Label>
                        <Select value={form.departure_type} onValueChange={(v) => setForm({ ...form, departure_type: v })}>
                            <SelectTrigger className="h-9 border-slate-200 rounded-lg text-xs font-medium w-full">
                                <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                                {DEPARTURE_TYPES.map((t) => (
                                    <SelectItem key={t.value} value={t.value} className="text-xs font-medium">{t.label}</SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    </div>
                </div>

                {isSale && (
                    <div className="p-4 bg-slate-50/60 border border-slate-100 rounded-xl space-y-3 animate-fadeIn">
                        <p className="text-[11px]  uppercase tracking-wider text-slate-400 flex items-center gap-1">
                            <User className="h-3.5 w-3.5 text-[#004f7d]" /> Datos del Comprador
                        </p>
                        <div className="grid grid-cols-3 gap-2">
                            <Select value={form.customer_document_type} onValueChange={(v) => setForm({ ...form, customer_document_type: v })}>
                                <SelectTrigger className="h-9 border-slate-200 rounded-lg text-xs font-medium bg-white w-full">
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                    {DOC_TYPES.map((d) => (
                                        <SelectItem key={d.value} value={d.value} className="text-xs">{d.label}</SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                            <div className="col-span-2">
                                <Input
                                    className="h-9 border-slate-200 rounded-lg text-xs bg-white"
                                    value={form.customer_document}
                                    onChange={(e) => setForm({ ...form, customer_document: e.target.value })}
                                    placeholder="Número de documento..."
                                    maxLength={15}
                                />
                            </div>
                        </div>
                        {errors.customer_document && <p className="text-[10px] font-bold text-rose-600">{errors.customer_document}</p>}
                        <Input
                            className="h-9 border-slate-200 rounded-lg text-xs bg-white"
                            value={form.customer_name}
                            onChange={(e) => setForm({ ...form, customer_name: e.target.value })}
                            placeholder="Nombre comercial o Razón Social"
                        />
                    </div>
                )}

                <div className="p-4 bg-slate-50/60 border border-slate-100 rounded-xl space-y-3 animate-fadeIn gap-4">
                    <Label className="text-xs font-semibold text-slate-500 flex items-center gap-1">
                        <FileText className="h-3.5 w-3.5" /> Justificación u Observaciones
                    </Label>
                    <Textarea
                        value={form.notes}
                        onChange={(e) => setForm({ ...form, notes: e.target.value })}
                        placeholder="Escribe el motivo de la salida o notas internas..."
                        rows={2}
                        className="resize-none text-xs border-slate-200 rounded-lg"
                    />
                </div>
            </CardContent>
        </Card>
    )
}
