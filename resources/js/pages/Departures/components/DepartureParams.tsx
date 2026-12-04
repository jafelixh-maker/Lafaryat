"use client"

import { Building2, Calendar, Check, FileText, MapPin, Search, X } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'

export interface ClientOption {
    id: number
    name: string
    document: string | null
    province: string | null
}

interface Props {
    form: {
        client_id: number | null
        departure_date: string
        notes: string
    }
    setForm: React.Dispatch<React.SetStateAction<any>>
    errors: Record<string, string>
    clients: ClientOption[]
}

function normalize(text: string) {
    return text.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
}

export function DepartureParams({ form, setForm, errors, clients }: Props) {
    const [query, setQuery] = useState('')
    const selected = clients.find((c) => c.id === form.client_id) ?? null

    const matches = useMemo(() => {
        const q = normalize(query.trim())
        const list = q
            ? clients.filter((c) => normalize(`${c.name} ${c.document ?? ''} ${c.province ?? ''}`).includes(q))
            : clients

        return list.slice(0, 60)
    }, [clients, query])

    return (
        <Card className="bg-white">
            <CardHeader className="border-b border-slate-100">
                <CardTitle className="text-xs font-bold uppercase tracking-wider text-[#004f7d]">Datos de la salida</CardTitle>
            </CardHeader>

            <CardContent className="space-y-4">
                <div className="space-y-1.5">
                    <Label className="flex items-center gap-1 text-xs font-semibold text-slate-600">
                        <Calendar className="h-3.5 w-3.5" /> Fecha
                    </Label>
                    <Input
                        type="date"
                        className="h-9 rounded-lg border-slate-200 text-xs font-medium"
                        value={form.departure_date}
                        onChange={(e) => setForm({ ...form, departure_date: e.target.value })}
                    />
                </div>

                {/* Cliente registrado */}
                <div className="space-y-1.5">
                    <Label className="flex items-center gap-1 text-xs font-semibold text-slate-600">
                        <Building2 className="h-3.5 w-3.5" /> Cliente
                    </Label>

                    {selected ? (
                        <div className="flex items-start justify-between gap-3 rounded-xl border border-[#004f7d]/20 bg-[#004f7d]/5 p-3">
                            <div className="min-w-0">
                                <p className="text-sm font-semibold leading-snug text-[#003a5c]">{selected.name}</p>
                                <p className="mt-0.5 flex flex-wrap gap-x-3 text-[11px] text-slate-500">
                                    {selected.document && <span>RUC/DNI: {selected.document}</span>}
                                    {selected.province && (
                                        <span className="inline-flex items-center gap-0.5">
                                            <MapPin className="h-3 w-3" /> {selected.province}
                                        </span>
                                    )}
                                </p>
                            </div>
                            <button
                                type="button"
                                onClick={() => setForm({ ...form, client_id: null })}
                                className="shrink-0 rounded-md p-1 text-slate-400 hover:bg-white hover:text-rose-600"
                                title="Cambiar cliente"
                            >
                                <X className="h-4 w-4" />
                            </button>
                        </div>
                    ) : (
                        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
                            <div className="relative border-b border-slate-100">
                                <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                                <Input
                                    value={query}
                                    onChange={(e) => setQuery(e.target.value)}
                                    placeholder="Buscar por nombre, RUC o provincia..."
                                    className="h-10 rounded-none border-0 pl-9 text-xs shadow-none focus-visible:ring-0"
                                />
                            </div>
                            <ul className="max-h-60 overflow-y-auto py-1">
                                {matches.length === 0 && (
                                    <li className="px-3 py-4 text-center text-xs text-slate-400">
                                        No hay clientes con ese dato. Regístralo primero en Clientes.
                                    </li>
                                )}
                                {matches.map((c) => (
                                    <li key={c.id}>
                                        <button
                                            type="button"
                                            onClick={() => {
                                                setForm({ ...form, client_id: c.id })
                                                setQuery('')
                                            }}
                                            className="flex w-full items-start gap-2 px-3 py-2 text-left hover:bg-[#004f7d]/5"
                                        >
                                            <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-transparent" />
                                            <span className="min-w-0">
                                                <span className="block text-xs font-semibold leading-snug text-slate-800">{c.name}</span>
                                                <span className="block text-[11px] text-slate-400">
                                                    {[c.document, c.province].filter(Boolean).join(' · ') || 'Sin documento'}
                                                </span>
                                            </span>
                                        </button>
                                    </li>
                                ))}
                            </ul>
                        </div>
                    )}
                    {errors.client_id && <p className="text-[11px] font-semibold text-rose-600">{errors.client_id}</p>}
                </div>

                <div className="space-y-1.5">
                    <Label className="flex items-center gap-1 text-xs font-semibold text-slate-600">
                        <FileText className="h-3.5 w-3.5" /> Observaciones
                    </Label>
                    <Textarea
                        value={form.notes}
                        onChange={(e) => setForm({ ...form, notes: e.target.value })}
                        placeholder="Observaciones de la salida (opcional)"
                        rows={2}
                        className="resize-none rounded-lg border-slate-200 text-xs"
                    />
                </div>
            </CardContent>
        </Card>
    )
}
