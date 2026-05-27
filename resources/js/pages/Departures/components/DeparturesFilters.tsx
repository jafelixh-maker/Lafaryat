"use client"

import { router } from '@inertiajs/react'
import { Search, X, Calendar } from 'lucide-react'
import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
    Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@/components/ui/select'

interface Filters {
    search?: string
    departure_type?: string
    status?: string
    date_from?: string
    date_to?: string
}

interface Props {
    filters: Filters
}

export function DeparturesFilters({ filters }: Props) {
    const [search, setSearch] = useState(filters.search ?? '')

    function applyFilter(key: string, value: string) {
        router.get('/departures', {
            ...filters,
            [key]: value || undefined,
        }, { preserveState: true, preserveScroll: true, replace: true })
    }

    function clearFilters() {
        setSearch('')
        router.get('/departures', {}, { preserveScroll: true })
    }

    const hasFilters = Object.values(filters).some(Boolean)

    return (
        <div className="flex flex-wrap items-end gap-4 bg-white p-4 border border-slate-100 rounded-xl shadow-sm w-full">

            {/* ── Búsqueda Global por Texto ── */}
            <div className="flex flex-col gap-1.5 flex-1 min-w-[240px]">
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Búsqueda rápida</span>
                <div className="relative">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                    <Input
                        className="pl-9 h-9 border-slate-200 focus-visible:ring-primary focus-visible:border-primary rounded-lg text-xs font-medium"
                        placeholder="Nº salida, cliente, documento..."
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        onKeyDown={(e) => e.key === 'Enter' && applyFilter('search', search)}
                        onBlur={() => applyFilter('search', search)}
                    />
                </div>
            </div>

            {/* ── Filtro por Tipo de Salida ── */}
            <div className="flex flex-col gap-1.5 min-w-[150px]">
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Tipo de salida</span>
                <Select
                    value={filters.departure_type ?? 'all'}
                    onValueChange={(val) => applyFilter('departure_type', val === 'all' ? '' : val)}
                >
                    <SelectTrigger className="h-9 border-slate-200 rounded-lg text-xs font-semibold text-slate-700 focus:ring-primary">
                        <SelectValue placeholder="Tipo" />
                    </SelectTrigger>
                    <SelectContent className="rounded-xl shadow-xl border-slate-100 text-xs font-medium">
                        <SelectItem value="all" className="cursor-pointer">Todos los tipos</SelectItem>
                        <SelectItem value="sale" className="cursor-pointer">Venta</SelectItem>
                        <SelectItem value="transfer" className="cursor-pointer">Transferencia</SelectItem>
                        <SelectItem value="loss" className="cursor-pointer">Merma</SelectItem>
                        <SelectItem value="expired" className="cursor-pointer">Baja por vencimiento</SelectItem>
                    </SelectContent>
                </Select>
            </div>

            {/* ── Filtro por Estado Operativo ── */}
            <div className="flex flex-col gap-1.5 min-w-[130px]">
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Estado</span>
                <Select
                    value={filters.status ?? 'all'}
                    onValueChange={(val) => applyFilter('status', val === 'all' ? '' : val)}
                >
                    <SelectTrigger className="h-9 border-slate-200 rounded-lg text-xs font-semibold text-slate-700 focus:ring-primary">
                        <SelectValue placeholder="Estado" />
                    </SelectTrigger>
                    <SelectContent className="rounded-xl shadow-xl border-slate-100 text-xs font-medium">
                        <SelectItem value="all" className="cursor-pointer">Todos los estados</SelectItem>
                        <SelectItem value="draft" className="cursor-pointer text-amber-600 font-medium">Borrador</SelectItem>
                        <SelectItem value="confirmed" className="cursor-pointer text-emerald-600 font-medium">Confirmado</SelectItem>
                        <SelectItem value="cancelled" className="cursor-pointer text-rose-600 font-medium">Anulado</SelectItem>
                    </SelectContent>
                </Select>
            </div>

            {/* ── Rango de Fechas (Desde / Hasta) ── */}
            <div className="flex flex-col gap-1.5">
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1">
                    <Calendar className="h-3 w-3 text-slate-400" /> Período de emisión
                </span>
                <div className="flex items-center gap-2">
                    <div className="relative">
                        <Input
                            type="date"
                            className="h-9 border-slate-200 rounded-lg text-xs font-bold text-slate-700 focus-visible:ring-primary"
                            value={filters.date_from ?? ''}
                            onChange={(e) => applyFilter('date_from', e.target.value)}
                        />
                    </div>
                    <span className="text-slate-300 text-xs font-bold">—</span>
                    <div className="relative">
                        <Input
                            type="date"
                            className="h-9 border-slate-200 rounded-lg text-xs font-bold text-slate-700 focus-visible:ring-primary"
                            value={filters.date_to ?? ''}
                            onChange={(e) => applyFilter('date_to', e.target.value)}
                        />
                    </div>
                </div>
            </div>

            {/* ── Acción Limpiar Filtros Ejecutados ── */}
            {hasFilters && (
                <Button
                    variant="ghost"
                    size="sm"
                    onClick={clearFilters}
                    className="text-xs font-bold text-rose-500 hover:text-rose-600 hover:bg-rose-50/60 h-9 px-3 rounded-lg transition-all"
                >
                    <X className="h-3.5 w-3.5 mr-1.5" />
                    Limpiar Filtros
                </Button>
            )}
        </div>
    )
}