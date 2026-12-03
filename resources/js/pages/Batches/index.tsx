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

            <div className="lafaryat-page">
                <div className="lafaryat-page-header">
                    <div className="flex items-center gap-4">
                        <span className="lafaryat-page-icon">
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
