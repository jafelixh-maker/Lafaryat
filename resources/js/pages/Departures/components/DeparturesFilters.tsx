import { router } from '@inertiajs/react'
import { Search, X } from 'lucide-react'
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
        }, { preserveState: true, replace: true })
    }

    function clearFilters() {
        setSearch('')
        router.get('/departures')
    }

    const hasFilters = Object.values(filters).some(Boolean)

    return (
        <div className="flex flex-wrap items-center gap-3">
            <div className="relative flex-1 min-w-[200px]">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                <Input
                    className="pl-9"
                    placeholder="Nº salida, cliente, documento..."
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && applyFilter('search', search)}
                    onBlur={() => applyFilter('search', search)}
                />
            </div>

            <Select
                value={filters.departure_type ?? 'all'}
                onValueChange={(val) => applyFilter('departure_type', val === 'all' ? '' : val)}
            >
                <SelectTrigger className="w-40">
                    <SelectValue placeholder="Tipo" />
                </SelectTrigger>
                <SelectContent>
                    <SelectItem value="all">Todos los tipos</SelectItem>
                    <SelectItem value="sale">Venta</SelectItem>
                    <SelectItem value="transfer">Transferencia</SelectItem>
                    <SelectItem value="loss">Merma</SelectItem>
                    <SelectItem value="expired">Baja por vencimiento</SelectItem>
                </SelectContent>
            </Select>

            <Select
                value={filters.status ?? 'all'}
                onValueChange={(val) => applyFilter('status', val === 'all' ? '' : val)}
            >
                <SelectTrigger className="w-36">
                    <SelectValue placeholder="Estado" />
                </SelectTrigger>
                <SelectContent>
                    <SelectItem value="all">Todos</SelectItem>
                    <SelectItem value="draft">Borrador</SelectItem>
                    <SelectItem value="confirmed">Confirmado</SelectItem>
                    <SelectItem value="cancelled">Anulado</SelectItem>
                </SelectContent>
            </Select>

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

            {hasFilters && (
                <Button variant="ghost" size="sm" onClick={clearFilters} className="text-gray-500">
                    <X className="h-4 w-4 mr-1" />
                    Limpiar
                </Button>
            )}
        </div>
    )
}