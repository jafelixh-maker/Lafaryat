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
        }, { preserveState: true, replace: true })
    }

    function handleSearchKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
        if (e.key === 'Enter') {
            applyFilter('search', search)
        }
    }

    function clearFilters() {
        setSearch('')
        router.get('/products')
    }

    const hasFilters = Object.values(filters).some(Boolean)

    return (
        <div className="flex flex-wrap items-center gap-3">
            {/* Búsqueda */}
            <div className="relative flex-1 min-w-55">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                <Input
                    className="pl-9"
                    placeholder="Nombre, SKU, código de barras, principio activo..."
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    onKeyDown={handleSearchKeyDown}
                    onBlur={() => applyFilter('search', search)}
                />
            </div>

            {/* Categoría */}
            <Select
                value={filters.category_id ?? 'all'}
                onValueChange={(val) => applyFilter('category_id', val === 'all' ? '' : val)}
            >
                <SelectTrigger className="w-44">
                    <SelectValue placeholder="Categoría" />
                </SelectTrigger>
                <SelectContent>
                    <SelectItem value="all">Todas las categorías</SelectItem>
                    {categories.map((c) => (
                        <SelectItem key={c.id} value={c.id.toString()}>{c.name}</SelectItem>
                    ))}
                </SelectContent>
            </Select>

            {/* Laboratorio */}
            <Select
                value={filters.laboratory_id ?? 'all'}
                onValueChange={(val) => applyFilter('laboratory_id', val === 'all' ? '' : val)}
            >
                <SelectTrigger className="w-44">
                    <SelectValue placeholder="Laboratorio" />
                </SelectTrigger>
                <SelectContent>
                    <SelectItem value="all">Todos los laboratorios</SelectItem>
                    {laboratories.map((l) => (
                        <SelectItem key={l.id} value={l.id.toString()}>{l.name}</SelectItem>
                    ))}
                </SelectContent>
            </Select>

            {/* Estado stock */}
            <Select
                value={filters.status ?? 'all'}
                onValueChange={(val) => applyFilter('status', val === 'all' ? '' : val)}
            >
                <SelectTrigger className="w-40">
                    <SelectValue placeholder="Stock" />
                </SelectTrigger>
                <SelectContent>
                    <SelectItem value="all">Todo el stock</SelectItem>
                    <SelectItem value="low_stock">Stock bajo</SelectItem>
                    <SelectItem value="out_of_stock">Sin stock</SelectItem>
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