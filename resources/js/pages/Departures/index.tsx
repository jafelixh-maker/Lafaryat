import { Head, router } from '@inertiajs/react'
import { Plus, PackageMinus } from 'lucide-react'
import { Pagination } from '@/components/Pagination'
import { Button } from '@/components/ui/button'
import type { Departure, PaginatedData, PageProps } from '@/types'
import { DeparturesFilters } from './components/DeparturesFilters'
import { DeparturesTabs } from './components/DeparturesTabs'
import { DeparturesTable } from './components/DeparturesTable'

interface Props extends PageProps {
    departures: PaginatedData<Departure>
    openOrders?: number | null
    filters: {
        search?: string
        departure_type?: string
        status?: string
        date_from?: string
        date_to?: string
    }
}

export default function DeparturesIndex({ departures, filters, openOrders }: Props) {
    return (
        <>
            <Head title="Salidas" />

            <div className="lafaryat-page">
                <div className="lafaryat-page-header">
                    <div className="flex items-center gap-4">
                        <div>
                            <h1 className="text-2xl font-bold text-gray-900">Salidas</h1>
                            <p className="text-xs text-gray-500 mt-1">
                                Registro de salidas, ventas y despachos de productos
                            </p>
                        </div>
                    </div>
                    <Button onClick={() => router.get('/departures/create')}>
                        <Plus className="h-4 w-4 mr-2" />
                        Nueva salida
                    </Button>
                </div>

                <DeparturesTabs active="departures" openOrders={openOrders} />

                <DeparturesFilters filters={filters} />

                <DeparturesTable departures={departures.data} />

                <Pagination data={departures} />
            </div>
        </>
    )
}
