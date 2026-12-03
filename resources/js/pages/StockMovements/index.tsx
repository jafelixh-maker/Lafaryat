import { Head } from '@inertiajs/react'
import { ClipboardList } from 'lucide-react'
import { Pagination } from '@/components/Pagination'
import type { StockMovement, PaginatedData, SelectOption, PageProps } from '@/types'
import { MovementsFilters } from './components/Movementsfilters'
import { MovementsTable } from './components/Movementstable'

interface Props extends PageProps {
    movements: PaginatedData<StockMovement>
    filters: {
        product_id?: string
        type?: string
        date_from?: string
        date_to?: string
    }
    products: SelectOption[]
    types: { value: string; label: string }[]
}

export default function StockMovementsIndex({ movements, filters, products, types }: Props) {
    return (
        <>
            <Head title="Movimientos de stock" />

            <div className="lafaryat-page">
                <div className="lafaryat-page-header">
                    <div className="flex items-center gap-4">
                        <span className="lafaryat-page-icon">
                            <ClipboardList className="h-6 w-6 stroke-[2.5]" />
                        </span>
                        <div>
                            <h1 className="text-2xl font-bold text-gray-900">Movimientos de stock</h1>
                            <p className="text-sm text-gray-500 mt-1">
                                Historial completo de ingresos, salidas y ajustes (Kardex)
                            </p>
                        </div>
                    </div>
                </div>

                <MovementsFilters filters={filters} products={products} types={types} />

                <MovementsTable movements={movements.data} />

                <Pagination data={movements} />
            </div>
        </>
    )
}
