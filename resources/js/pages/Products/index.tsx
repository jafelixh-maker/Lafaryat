import { Head } from '@inertiajs/react'
import { Plus, Package } from 'lucide-react'
import { useState } from 'react'
import { Pagination } from '@/components/Pagination'
import { Button } from '@/components/ui/button'
import type { Product, PaginatedData, SelectOption, PageProps } from '@/types'
import { ProductFormModal } from './components/Productformmodal'
import { ProductsFilters } from './components/Productsfilters'
import { ProductsTable } from './components/Productstable'

interface Props extends PageProps {
    products: PaginatedData<Product>
    filters: {
        search?: string
        category_id?: string
        laboratory_id?: string
        status?: string
    }
    categories: SelectOption[]
    laboratories: SelectOption[]
}

export default function ProductsIndex({ products, filters, categories, laboratories }: Props) {
    const [modalOpen, setModalOpen] = useState(false)
    const [editing, setEditing] = useState<Product | null>(null)

    function handleEdit(product: Product) {
        setEditing(product)
        setModalOpen(true)
    }

    function handleCloseModal() {
        setModalOpen(false)
        setEditing(null)
    }

    return (
        <>
            <Head title="Productos" />

            <div className="flex flex-col gap-6 p-6">
                <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-6 pb-5 border-b border-slate-200/80 ">
                    <div className="flex items-center gap-4">
                        <span className="p-3 bg-gradient-to-br from-[#215de5]/10 to-indigo-600/10 text-[#215de5] rounded-2xl border border-blue-100 shadow-sm shrink-0 mt-0.5">
                            <Package className="h-6 w-6 stroke-[2.5]" />
                        </span>
                        <div>
                            <h1 className="text-2xl font-bold text-gray-900">Productos</h1>
                            <p className="text-sm text-gray-500 mt-1">
                                Gestiona el catálogo de productos de la droguería
                            </p>
                        </div>
                    </div>
                    <Button onClick={() => setModalOpen(true)}>
                        <Plus className="h-4 w-4 mr-2" />
                        Nuevo producto
                    </Button>
                </div>

                <ProductsFilters
                    filters={filters}
                    categories={categories}
                    laboratories={laboratories}
                />

                <ProductsTable
                    products={products.data}
                    onEdit={handleEdit}
                />

                <Pagination data={products} />
            </div>

            <ProductFormModal
                open={modalOpen}
                onOpenChange={handleCloseModal}
                product={editing}
                categories={categories}
                laboratories={laboratories}
            />
        </>
    )
}