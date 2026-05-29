import { Head, router } from '@inertiajs/react'
import { Plus, PackageMinus } from 'lucide-react'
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
                <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-6 pb-5 border-b border-slate-200/80 ">
                    <div className="flex items-center gap-4">
                        <span className="p-3 bg-gradient-to-br from-[#215de5]/10 to-indigo-600/10 text-[#215de5] rounded-2xl border border-blue-100 shadow-sm shrink-0 mt-0.5">
                            <PackageMinus className="h-6 w-6 stroke-[2.5]" />
                        </span>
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

                <DeparturesFilters filters={filters} />

                <DeparturesTable departures={departures.data} />

                <Pagination data={departures} />
            </div>
        </>
    )
}