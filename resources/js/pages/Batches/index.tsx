import { Head } from '@inertiajs/react'
import { Plus } from 'lucide-react'
import { useState } from 'react'
import { Pagination } from '@/components/Pagination'
import { Button } from '@/components/ui/button'
import type { Batch, PaginatedData, SelectOption, PageProps } from '@/types'
import { BatchesFilters } from './components/BatchesFilters'
import { BatchesTable } from './components/BatchesTable'
import { BatchFormModal } from './components/BatchFormModal'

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
    const [modalOpen, setModalOpen] = useState(false)
    const [editing, setEditing] = useState<Batch | null>(null)

    function handleEdit(batch: Batch) {
        setEditing(batch)
        setModalOpen(true)
    }

    function handleCloseModal() {
        setModalOpen(false)
        setEditing(null)
    }

    return (
        <>
            <Head title="Lotes" />

            <div className="flex flex-col gap-6 p-6">
                <div className="flex items-center justify-between">
                    <div>
                        <h1 className="text-2xl font-bold text-gray-900">Lotes</h1>
                        <p className="text-sm text-gray-500 mt-1">
                            Gestiona los lotes de productos y fechas de vencimiento
                        </p>
                    </div>
                    <Button onClick={() => setModalOpen(true)}>
                        <Plus className="h-4 w-4 mr-2" />
                        Nuevo lote
                    </Button>
                </div>

                <BatchesFilters filters={filters} products={products} />

                <BatchesTable batches={batches.data} onEdit={handleEdit} />

                <Pagination data={batches} />
            </div>

            <BatchFormModal
                open={modalOpen}
                onOpenChange={handleCloseModal}
                batch={editing}
                products={products}
            />
        </>
    )
}