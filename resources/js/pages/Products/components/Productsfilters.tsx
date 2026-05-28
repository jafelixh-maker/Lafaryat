"use client"

import { router } from '@inertiajs/react'
import { Search, X, Tag, Building2, Layers } from 'lucide-react'
import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
    Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@/components/ui/select'
import type { SelectOption } from '@/types'

interface Filters {
    search?: string
    category_id?: string
    laboratory_id?: string
    status?: string
}

interface Props {
    filters: Filters
    categories: SelectOption[]
    laboratories: SelectOption[]
}

export function ProductsFilters({ filters, categories, laboratories }: Props) {
    const [search, setSearch] = useState(filters.search ?? '')

    function applyFilter(key: string, value: string) {
        router.get('/products', {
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
        router.get('/products', {}, { preserveScroll: true })
    }

    const hasFilters = Object.values(filters).some(Boolean)

    return (
        <div className="flex flex-wrap items-end gap-4 bg-white p-4 border border-slate-100 rounded-xl shadow-sm w-full">

            {/* ── Búsqueda Global ── */}
            <div className="flex flex-col gap-1.5 flex-1 min-w-[280px]">
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Buscar Medicamento</span>
                <div className="relative">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                    <Input
                        className="pl-9 h-9 border-slate-200 rounded-lg text-xs"
                        placeholder="Nombre, SKU, principio activo..."
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        onKeyDown={handleSearchKeyDown}
                        onBlur={() => applyFilter('search', search)}
                    />
                </div>
            </div>

            {/* ── Filtro por Categoría ── */}
            <div className="flex flex-col gap-1.5 min-w-[160px]">
                <span className="text-[11px]  uppercase tracking-wider text-slate-400 flex items-center gap-1">
                    <Tag className="h-3 w-3" /> Categoría
                </span>
                <Select
                    value={filters.category_id ?? 'all'}
                    onValueChange={(val) => applyFilter('category_id', val === 'all' ? '' : val)}
                >
                    <SelectTrigger className="h-9 border-slate-200 rounded-lg text-xs font-semibold text-slate-700 focus:ring-primary">
                        <SelectValue placeholder="Categoría" />
                    </SelectTrigger>
                    <SelectContent className="rounded-xl shadow-xl border-slate-100 text-xs font-medium max-h-60">
                        <SelectItem value="all" className="cursor-pointer">Todas las categorías</SelectItem>
                        {categories.map((c) => (
                            <SelectItem key={c.id} value={c.id.toString()} className="cursor-pointer">
                                {c.name}
                            </SelectItem>
                        ))}
                    </SelectContent>
                </Select>
            </div>

            {/* ── Filtro por Laboratorio ── */}
            <div className="flex flex-col gap-1.5 min-w-[160px]">
                <span className="text-[11px]  uppercase tracking-wider text-slate-400 flex items-center gap-1">
                    <Building2 className="h-3 w-3" /> Laboratorio
                </span>
                <Select
                    value={filters.laboratory_id ?? 'all'}
                    onValueChange={(val) => applyFilter('laboratory_id', val === 'all' ? '' : val)}
                >
                    <SelectTrigger className="h-9 border-slate-200 rounded-lg text-xs font-semibold text-slate-700 focus:ring-primary">
                        <SelectValue placeholder="Laboratorio" />
                    </SelectTrigger>
                    <SelectContent className="rounded-xl shadow-xl border-slate-100 text-xs font-medium max-h-60">
                        <SelectItem value="all" className="cursor-pointer">Todos los laboratorios</SelectItem>
                        {laboratories.map((l) => (
                            <SelectItem key={l.id} value={l.id.toString()} className="cursor-pointer">
                                {l.name}
                            </SelectItem>
                        ))}
                    </SelectContent>
                </Select>
            </div>

            {/* ── Filtro por Estado de Existencias ── */}
            <div className="flex flex-col gap-1.5 min-w-[140px]">
                <span className="text-[11px]  uppercase tracking-wider text-slate-400 flex items-center gap-1">
                    <Layers className="h-3 w-3" /> Nivel de Stock
                </span>
                <Select
                    value={filters.status ?? 'all'}
                    onValueChange={(val) => applyFilter('status', val === 'all' ? '' : val)}
                >
                    <SelectTrigger className="h-9 border-slate-200 rounded-lg text-xs font-semibold text-slate-700 focus:ring-primary">
                        <SelectValue placeholder="Stock" />
                    </SelectTrigger>
                    <SelectContent className="rounded-xl shadow-xl border-slate-100 text-xs font-medium">
                        <SelectItem value="all" className="cursor-pointer">Todo el stock</SelectItem>
                        <SelectItem value="low_stock" className="cursor-pointer text-amber-600 font-semibold">Stock bajo</SelectItem>
                        <SelectItem value="out_of_stock" className="cursor-pointer text-rose-600 font-semibold">Sin stock</SelectItem>
                    </SelectContent>
                </Select>
            </div>

            {/* ── Acción de Limpieza ── */}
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