import { Head } from '@inertiajs/react'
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
                <div className="flex items-center justify-between">
                    <div>
                        <h1 className="text-2xl font-bold text-gray-900">Lotes</h1>
                        <p className="text-sm text-gray-500 mt-1">
                            Consulta y seguimiento de lotes y fechas de vencimiento.
                            Los lotes se crean automáticamente al registrar ingresos.
                        </p>
                    </div>
                </div>

                <BatchesFilters filters={filters} products={products} />

                <BatchesTable batches={batches.data} />

                <Pagination data={batches} />
            </div>
        </>
    )
}