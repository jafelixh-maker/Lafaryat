"use client"

import { router } from '@inertiajs/react'
import { X, Calendar, Package, Layers } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
    Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@/components/ui/select'
import type { SelectOption } from '@/types'

interface Filters {
    product_id?: string
    type?: string
    date_from?: string
    date_to?: string
}

interface Props {
    filters: Filters
    products: SelectOption[]
    types: { value: string; label: string }[]
}

export function MovementsFilters({ filters, products, types }: Props) {
    function applyFilter(key: string, value: string) {
        router.get('/stock-movements', {
            ...filters,
            [key]: value || undefined,
        }, { preserveState: true, preserveScroll: true, replace: true })
    }

    function clearFilters() {
        router.get('/stock-movements', {}, { preserveScroll: true })
    }

    const hasFilters = Object.values(filters).some(Boolean)

    return (
        <div className="flex flex-wrap items-end gap-4 bg-white p-4 border border-slate-100 rounded-xl shadow-sm w-full">

            {/* ── Filtro por Producto ── */}
            <div className="flex flex-col gap-1.5 flex-1 min-w-[220px]">
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1">
                    <Package className="h-3 w-3" /> Medicamento
                </span>
                <Select
                    value={filters.product_id ?? 'all'}
                    onValueChange={(val) => applyFilter('product_id', val === 'all' ? '' : val)}
                >
                    <SelectTrigger className="h-9 border-slate-200 rounded-lg text-xs font-semibold text-slate-700 focus:ring-primary">
                        <SelectValue placeholder="Todos los productos" />
                    </SelectTrigger>
                    <SelectContent className="rounded-xl shadow-xl border-slate-100 text-xs font-medium max-h-60">
                        <SelectItem value="all" className="cursor-pointer">Todos los productos</SelectItem>
                        {products.map((p) => (
                            <SelectItem key={p.id} value={p.id.toString()} className="cursor-pointer">
                                {p.name}
                            </SelectItem>
                        ))}
                    </SelectContent>
                </Select>
            </div>

            {/* ── Filtro por Tipo de Movimiento ── */}
            <div className="flex flex-col gap-1.5 min-w-[160px]">
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1">
                    <Layers className="h-3 w-3" /> Tipo operación
                </span>
                <Select
                    value={filters.type ?? 'all'}
                    onValueChange={(val) => applyFilter('type', val === 'all' ? '' : val)}
                >
                    <SelectTrigger className="h-9 border-slate-200 rounded-lg text-xs font-semibold text-slate-700 focus:ring-primary">
                        <SelectValue placeholder="Todos los tipos" />
                    </SelectTrigger>
                    <SelectContent className="rounded-xl shadow-xl border-slate-100 text-xs font-medium">
                        <SelectItem value="all" className="cursor-pointer">Todos los tipos</SelectItem>
                        {types.map((t) => (
                            <SelectItem key={t.value} value={t.value} className="cursor-pointer">
                                {t.label}
                            </SelectItem>
                        ))}
                    </SelectContent>
                </Select>
            </div>

            {/* ── Rango de Fechas del Kardex ── */}
            <div className="flex flex-col gap-1.5">
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1">
                    <Calendar className="h-3 w-3 text-slate-400" /> Período del historial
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

            {/* ── Acción de Limpieza de Filtros ── */}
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