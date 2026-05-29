import { Head } from '@inertiajs/react'
import { Archive } from 'lucide-react'
import { Pagination } from '@/components/Pagination'
import type { Batch, PaginatedData, SelectOption, PageProps } from '@/types'
import { BatchesFilters } from './components/BatchesFilters'
import { BatchesTable } from './components/BatchesTable'

interface Props extends PageProps {
    batches: PaginatedData<Batch>
    filters: {
        search?: string
        product_id?: string
        status?: string
        expiring_within?: string
    }
    products: SelectOption[]
}

export default function BatchesIndex({ batches, filters, products }: Props) {
    return (
        <>
            <Head title="Lotes" />

            <div className="flex flex-col gap-6 p-6">
                <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-6 pb-5 border-b border-slate-200/80 ">
                    <div className="flex items-center gap-4">
                        <span className="p-3 bg-gradient-to-br from-[#215de5]/10 to-indigo-600/10 text-[#215de5] rounded-2xl border border-blue-100 shadow-sm shrink-0 mt-0.5">
                            <Archive className="h-6 w-6 stroke-[2.5]" />
                        </span>
                        <div>
                            <h1 className="text-2xl font-bold text-gray-900">Lotes</h1>
                            <p className="text-sm text-gray-500 mt-1">
                                Consulta y seguimiento de lotes y fechas de vencimiento.
                                Los lotes se crean automáticamente al registrar ingresos.
                            </p>
                        </div>
                    </div>
                </div>

                <BatchesFilters filters={filters} products={products} />

                <BatchesTable batches={batches.data} />

                <Pagination data={batches} />
            </div>
        </>
    )
}