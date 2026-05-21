import { router } from '@inertiajs/react'
import { Search, X } from 'lucide-react'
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
        }, { preserveState: true, replace: true })
    }

    function handleSearchKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
        if (e.key === 'Enter') {
            applyFilter('search', search)
        }
    }

    function clearFilters() {
        setSearch('')
        router.get('/batches')
    }

    const hasFilters = Object.values(filters).some(Boolean)

    return (
        <div className="flex flex-wrap items-center gap-3">
            {/* Búsqueda */}
            <div className="relative flex-1 min-w-[200px]">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                <Input
                    className="pl-9"
                    placeholder="Buscar por nº lote o producto..."
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    onKeyDown={handleSearchKeyDown}
                    onBlur={() => applyFilter('search', search)}
                />
            </div>

            {/* Producto */}
            <Select
                value={filters.product_id ?? 'all'}
                onValueChange={(val) => applyFilter('product_id', val === 'all' ? '' : val)}
            >
                <SelectTrigger className="w-48">
                    <SelectValue placeholder="Producto" />
                </SelectTrigger>
                <SelectContent>
                    <SelectItem value="all">Todos los productos</SelectItem>
                    {products.map((p) => (
                        <SelectItem key={p.id} value={p.id.toString()}>{p.name}</SelectItem>
                    ))}
                </SelectContent>
            </Select>

            {/* Estado */}
            <Select
                value={filters.status ?? 'all'}
                onValueChange={(val) => applyFilter('status', val === 'all' ? '' : val)}
            >
                <SelectTrigger className="w-36">
                    <SelectValue placeholder="Estado" />
                </SelectTrigger>
                <SelectContent>
                    <SelectItem value="all">Todos</SelectItem>
                    <SelectItem value="active">Activo</SelectItem>
                    <SelectItem value="expired">Vencido</SelectItem>
                    <SelectItem value="depleted">Agotado</SelectItem>
                    <SelectItem value="recalled">Retirado</SelectItem>
                </SelectContent>
            </Select>

            {/* Próximos a vencer */}
            <Select
                value={filters.expiring_within ?? 'all'}
                onValueChange={(val) => applyFilter('expiring_within', val === 'all' ? '' : val)}
            >
                <SelectTrigger className="w-44">
                    <SelectValue placeholder="Vencimiento" />
                </SelectTrigger>
                <SelectContent>
                    <SelectItem value="all">Todos</SelectItem>
                    <SelectItem value="30">Vence en 30 días</SelectItem>
                    <SelectItem value="60">Vence en 60 días</SelectItem>
                    <SelectItem value="90">Vence en 90 días</SelectItem>
                </SelectContent>
            </Select>

            {hasFilters && (
                <Button variant="ghost" size="sm" onClick={clearFilters} className="text-gray-500">
                    <X className="h-4 w-4 mr-1" />
                    Limpiar
                </Button>
            )}
        </div>
    )
}