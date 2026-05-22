import { Head, router } from '@inertiajs/react'
import { Plus } from 'lucide-react'
import { Pagination } from '@/components/Pagination'
import { Button } from '@/components/ui/button'
import type { Departure, PaginatedData, PageProps } from '@/types'
import { DeparturesFilters } from './components/DeparturesFilters'
import { DeparturesTable } from './components/DeparturesTable'

interface Props extends PageProps {
    departures: PaginatedData<Departure>
    filters: {
        search?: string
        departure_type?: string
        status?: string
        date_from?: string
        date_to?: string
    }
}

export default function DeparturesIndex({ departures, filters }: Props) {
    return (
        <>
            <Head title="Salidas" />

            <div className="flex flex-col gap-6 p-6">
                <div className="flex items-center justify-between">
                    <div>
                        <h1 className="text-2xl font-bold text-gray-900">Salidas</h1>
                        <p className="text-sm text-gray-500 mt-1">
                            Registro de salidas, ventas y despachos de productos
                        </p>
                    </div>
                    <Button onClick={() => router.get('/departures/create')}>
                        <Plus className="h-4 w-4 mr-2" />
                        Nueva salida
                    </Button>
                </div>

                <DeparturesFilters filters={filters} />

                <DeparturesTable departures={departures.data} />

                <Pagination data={departures} />
            </div>
        </>
    )
}