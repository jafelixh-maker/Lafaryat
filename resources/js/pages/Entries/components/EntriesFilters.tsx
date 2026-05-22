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
    laboratory_id?: string
    status?: string
    date_from?: string
    date_to?: string
}

interface Props {
    filters: Filters
    laboratories: SelectOption[]
}

export function EntriesFilters({ filters, laboratories }: Props) {
    const [search, setSearch] = useState(filters.search ?? '')

    function applyFilter(key: string, value: string) {
        router.get('/entries', {
            ...filters,
            [key]: value || undefined,
        }, { preserveState: true, replace: true })
    }

    function clearFilters() {
        setSearch('')
        router.get('/entries')
    }

    const hasFilters = Object.values(filters).some(Boolean)

    return (
        <div className="flex flex-wrap items-center gap-3">
            <div className="relative flex-1 min-w-[200px]">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                <Input
                    className="pl-9"
                    placeholder="Nº ingreso o factura..."
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && applyFilter('search', search)}
                    onBlur={() => applyFilter('search', search)}
                />
            </div>

            <Select
                value={filters.laboratory_id ?? 'all'}
                onValueChange={(val) => applyFilter('laboratory_id', val === 'all' ? '' : val)}
            >
                <SelectTrigger className="w-48">
                    <SelectValue placeholder="Laboratorio" />
                </SelectTrigger>
                <SelectContent>
                    <SelectItem value="all">Todos los laboratorios</SelectItem>
                    {laboratories.map((l) => (
                        <SelectItem key={l.id} value={l.id.toString()}>{l.name}</SelectItem>
                    ))}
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