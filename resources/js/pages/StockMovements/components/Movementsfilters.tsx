import { router } from '@inertiajs/react'
import { X } from 'lucide-react'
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
        }, { preserveState: true, replace: true })
    }

    function clearFilters() {
        router.get('/stock-movements')
    }

    const hasFilters = Object.values(filters).some(Boolean)

    return (
        <div className="flex flex-wrap items-center gap-3">
            {/* Producto */}
            <Select
                value={filters.product_id ?? 'all'}
                onValueChange={(val) => applyFilter('product_id', val === 'all' ? '' : val)}
            >
                <SelectTrigger className="w-52">
                    <SelectValue placeholder="Todos los productos" />
                </SelectTrigger>
                <SelectContent>
                    <SelectItem value="all">Todos los productos</SelectItem>
                    {products.map((p) => (
                        <SelectItem key={p.id} value={p.id.toString()}>{p.name}</SelectItem>
                    ))}
                </SelectContent>
            </Select>

            {/* Tipo */}
            <Select
                value={filters.type ?? 'all'}
                onValueChange={(val) => applyFilter('type', val === 'all' ? '' : val)}
            >
                <SelectTrigger className="w-44">
                    <SelectValue placeholder="Todos los tipos" />
                </SelectTrigger>
                <SelectContent>
                    <SelectItem value="all">Todos los tipos</SelectItem>
                    {types.map((t) => (
                        <SelectItem key={t.value} value={t.value}>{t.label}</SelectItem>
                    ))}
                </SelectContent>
            </Select>

            {/* Rango de fechas */}
            <div className="flex items-center gap-2">
                <Input
                    type="date"
                    className="w-36"
                    value={filters.date_from ?? ''}
                    onChange={(e) => applyFilter('date_from', e.target.value)}
                />
                <span className="text-gray-400 text-sm">—</span>
                <Input
                    type="date"
                    className="w-36"
                    value={filters.date_to ?? ''}
                    onChange={(e) => applyFilter('date_to', e.target.value)}
                />
            </div>

            {hasFilters && (
                <Button variant="ghost" size="sm" onClick={clearFilters} className="text-gray-500">
                    <X className="h-4 w-4 mr-1" />
                    Limpiar
                </Button>
            )}
        </div>
    )
}