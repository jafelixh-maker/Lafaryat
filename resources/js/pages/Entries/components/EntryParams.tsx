"use client"

import { Calendar, Layers, FileText, Building2 } from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import type { SelectOption } from '@/types'

const DOC_TYPES = [
    { value: 'factura', label: 'Factura' },
    { value: 'guia_remision', label: 'Guía de Remisión' },
    { value: 'boleta', label: 'Boleta' },
    { value: 'nota_credito', label: 'Nota de Crédito' },
    { value: 'otro', label: 'Otro' },
]

interface Props {
    form: {
        laboratory_id: string
        document_type: string
        invoice_number: string
        entry_date: string
        notes: string
    }
    setForm: React.Dispatch<React.SetStateAction<any>>
    laboratories: SelectOption[]
    errors: Record<string, string>
}

export function EntryParams({ form, setForm, laboratories, errors }: Props) {
    return (
        <Card className="border-slate-100 shadow-sm bg-white rounded-xl gap-2">
            <CardHeader className="border-b flex border-slate-200">
                <CardTitle className="text-xs font-bold uppercase tracking-wider text-slate-400">Parámetros Operativos</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
                <div className="p-4 bg-slate-50/60 border border-slate-100 rounded-xl space-y-3 animate-fadeIn grid-cols-2 grid gap-4">
                    <div className="space-y-1.5">
                        <Label className="text-xs text-slate-500 flex items-center gap-1">
                            <Calendar className="h-3.5 w-3.5 text-slate-400" /> Fecha de Ingreso
                        </Label>
                        <Input
                            type="date"
                            className="h-9 border-slate-200 rounded-lg text-xs font-bold text-slate-700"
                            value={form.entry_date}
                            onChange={(e) => setForm({ ...form, entry_date: e.target.value })}
                        />
                    </div>
                    <div className="space-y-1.5">
                        <Label className="text-xs text-slate-500 flex items-center gap-1">
                            <Building2 className="h-3.5 w-3.5 text-slate-400" /> Laboratorio / Proveedor <span className="text-red-500">*</span>
                        </Label>
                        <Select value={form.laboratory_id} onValueChange={(v) => setForm({ ...form, laboratory_id: v })}>
                            <SelectTrigger className="h-9 border-slate-200 rounded-lg text-xs font-semibold text-slate-700 w-full focus:ring-primary">
                                <SelectValue placeholder="Seleccionar laboratorio de origen..." />
                            </SelectTrigger>
                            <SelectContent className="rounded-xl text-xs font-medium border-slate-100 shadow-xl">
                                {laboratories.map((l) => (
                                    <SelectItem key={l.id} value={l.id.toString()} className="cursor-pointer">
                                        {l.name}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                        {errors.laboratory_id && (
                            <p className="text-[10px] font-bold text-rose-600 mt-1">{errors.laboratory_id}</p>
                        )}
                    </div>
                </div>

                <div className="p-4 bg-slate-50/60 border border-slate-100 rounded-xl space-y-3 animate-fadeIn gap-4">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1">
                        <Layers className="h-3.5 w-3.5 text-primary" /> Sustento de Comprobante
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                        <Select value={form.document_type} onValueChange={(v) => setForm({ ...form, document_type: v })}>
                            <SelectTrigger className="h-9 border-slate-200 rounded-lg text-xs font-semibold bg-white w-full">
                                <SelectValue placeholder="Tipo documento..." />
                            </SelectTrigger>
                            <SelectContent className="rounded-xl text-xs font-medium border-slate-100 shadow-xl">
                                {DOC_TYPES.map((d) => (
                                    <SelectItem key={d.value} value={d.value} className="cursor-pointer">{d.label}</SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                        <div className="sm:col-span-2">
                            <Input
                                className="h-9 border-slate-200 rounded-lg text-xs font-mono font-bold bg-white"
                                value={form.invoice_number}
                                onChange={(e) => setForm({ ...form, invoice_number: e.target.value })}
                                placeholder="Número de serie/comprobante (Ej: F001-00002345)"
                            />
                        </div>
                    </div>
                </div>

                <div className="p-4 bg-slate-50/60 border border-slate-100 rounded-xl space-y-2 col-span-1 md:col-span-2">
                    <Label className="text-xs font-semibold text-slate-500 flex items-center gap-1">
                        <FileText className="h-3.5 w-3.5 text-slate-400" /> Notas o Glosa de Auditoría
                    </Label>
                    <Textarea
                        value={form.notes}
                        onChange={(e) => setForm({ ...form, notes: e.target.value })}
                        placeholder="Opcional. Notas o comentarios de auditoría interna sobre esta recepción..."
                        rows={2}
                        className="resize-none text-xs border-slate-200 rounded-lg"
                    />
                </div>
            </CardContent>
        </Card>
    )
}