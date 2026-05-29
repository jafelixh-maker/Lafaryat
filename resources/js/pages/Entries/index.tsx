import { Head, router } from '@inertiajs/react'
import { Plus, PackagePlus } from 'lucide-react'
import { Pagination } from '@/components/Pagination'
import { Button } from '@/components/ui/button'
import type { Entry, PaginatedData, SelectOption, PageProps } from '@/types'
import { EntriesFilters } from './components/EntriesFilters'
import { EntriesTable } from './components/EntriesTable'

interface Props extends PageProps {
    entries: PaginatedData<Entry>
    filters: {
        search?: string
        laboratory_id?: string
        status?: string
        date_from?: string
        date_to?: string
    }
    laboratories: SelectOption[]
}

export default function EntriesIndex({ entries, filters, laboratories }: Props) {
    return (
        <>
            <Head title="Ingresos" />

            <div className="flex flex-col gap-6 p-6">
                <div className="flex items-center justify-between pb-5 border-b border-slate-200/80 ">
                    <div className="flex items-center gap-4">
                        <span className="p-3 bg-gradient-to-br from-[#215de5]/10 to-indigo-600/10 text-[#215de5] rounded-2xl border border-blue-100 shadow-sm shrink-0 mt-0.5">
                            <PackagePlus className="h-6 w-6 stroke-[2.5]" />
                        </span>
                        <div>
                            <h1 className="text-2xl font-bold text-gray-900">Ingresos</h1>
                            <p className="text-xs text-gray-500 mt-1">
                                Registro de ingresos de productos al inventario
                            </p>
                        </div>
                    </div>
                    <Button onClick={() => router.get('/entries/create')}>
                        <Plus className="h-4 w-4 mr-2" />
                        Nuevo ingreso
                    </Button>
                </div>

                <EntriesFilters filters={filters} laboratories={laboratories} />

                <EntriesTable entries={entries.data} />

                <Pagination data={entries} />
            </div>
        </>
    )
}