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

            <div className="flex flex-col gap-6 p-6">
                <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-6 pb-5 border-b border-slate-200/80 ">
                    <div className="flex items-center gap-4">
                        <span className="p-3 bg-gradient-to-br from-[#215de5]/10 to-indigo-600/10 text-[#215de5] rounded-2xl border border-blue-100 shadow-sm shrink-0 mt-0.5">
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