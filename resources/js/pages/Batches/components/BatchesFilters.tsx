"use client"

import { router } from '@inertiajs/react'
import { Search, X, Package, Layers, CalendarClock } from 'lucide-react'
import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
    Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@/components/ui/select'
import type { SelectOption } from '@/types'

interface Filters {
    search?: string
    product_id?: string
    status?: string
    expiring_within?: string
}

interface Props {
    filters: Filters
    products: SelectOption[]
}

export function BatchesFilters({ filters, products }: Props) {
    const [search, setSearch] = useState(filters.search ?? '')

    function applyFilter(key: string, value: string) {
        router.get('/batches', {
            ...filters,
            [key]: value || undefined,
        }, { preserveState: true, preserveScroll: true, replace: true })
    }

    function handleSearchKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
        if (e.key === 'Enter') {
            applyFilter('search', search)
        }
    }

    function clearFilters() {
        setSearch('')
        router.get('/batches', {}, { preserveScroll: true })
    }

    const hasFilters = Object.values(filters).some(Boolean)

    return (
        <div className="flex flex-wrap items-end gap-4 bg-white p-4 border border-slate-100 rounded-xl shadow-sm w-full">

            {/* ── Búsqueda por Código o Nombre ── */}
            <div className="flex flex-col gap-1.5 flex-1 min-w-[240px]">
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Identificador del Lote</span>
                <div className="relative">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                    <Input
                        className="pl-9 h-9 border-slate-200 focus-visible:ring-primary focus-visible:border-primary rounded-lg text-xs font-medium"
                        placeholder="Buscar por nº lote o producto..."
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        onKeyDown={handleSearchKeyDown}
                        onBlur={() => applyFilter('search', search)}
                    />
                </div>
            </div>

            {/* ── Filtro por Medicamento ── */}
            <div className="flex flex-col gap-1.5 min-w-[180px]">
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1">
                    <Package className="h-3 w-3" /> Producto
                </span>
                <Select
                    value={filters.product_id ?? 'all'}
                    onValueChange={(val) => applyFilter('product_id', val === 'all' ? '' : val)}
                >
                    <SelectTrigger className="h-9 border-slate-200 rounded-lg text-xs font-semibold text-slate-700 focus:ring-primary">
                        <SelectValue placeholder="Producto" />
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

            {/* ── Filtro por Estado Operativo ── */}
            <div className="flex flex-col gap-1.5 min-w-[140px]">
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1">
                    <Layers className="h-3 w-3" /> Est. Del Lote
                </span>
                <Select
                    value={filters.status ?? 'all'}
                    onValueChange={(val) => applyFilter('status', val === 'all' ? '' : val)}
                >
                    <SelectTrigger className="h-9 w-full border-slate-200 rounded-lg text-xs font-semibold text-slate-700 focus:ring-primary">
                        <SelectValue placeholder="Estado" />
                    </SelectTrigger>
                    <SelectContent className="rounded-xl shadow-xl border-slate-100 text-xs font-medium">
                        <SelectItem value="all" className="cursor-pointer">Todos</SelectItem>
                        <SelectItem value="active" className="cursor-pointer text-emerald-600 font-semibold">Activo</SelectItem>
                        <SelectItem value="expired" className="cursor-pointer text-rose-600 font-semibold">Vencido</SelectItem>
                        <SelectItem value="depleted" className="cursor-pointer text-slate-400 font-semibold">Agotado</SelectItem>
                        <SelectItem value="recalled" className="cursor-pointer text-amber-600 font-semibold">Retirado</SelectItem>
                    </SelectContent>
                </Select>
            </div>

            {/* ── Alerta Temprana de Vencimiento ── */}
            <div className="flex flex-col gap-1.5 min-w-[160px]">
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1">
                    <CalendarClock className="h-3 w-3 text-slate-400" /> Ventana de Venc.
                </span>
                <Select
                    value={filters.expiring_within ?? 'all'}
                    onValueChange={(val) => applyFilter('expiring_within', val === 'all' ? '' : val)}
                >
                    <SelectTrigger className="h-9 w-full border-slate-200 rounded-lg text-xs font-semibold text-slate-700 focus:ring-primary">
                        <SelectValue placeholder="Vencimiento" />
                    </SelectTrigger>
                    <SelectContent className="rounded-xl shadow-xl border-slate-100 text-xs font-medium">
                        <SelectItem value="all" className="cursor-pointer">Cualquier fecha</SelectItem>
                        <SelectItem value="30" className="cursor-pointer text-rose-500 font-medium">Próximos 30 días</SelectItem>
                        <SelectItem value="60" className="cursor-pointer text-amber-500 font-medium">Próximos 60 días</SelectItem>
                        <SelectItem value="90" className="cursor-pointer text-slate-600 font-medium">Próximos 90 días</SelectItem>
                    </SelectContent>
                </Select>
            </div>

            {/* ── Botón Limpiar ── */}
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