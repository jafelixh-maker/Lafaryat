import { Head, Link } from '@inertiajs/react'
import { Barcode, Plus, Package } from 'lucide-react'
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

            <div className="lafaryat-page">
                <div className="lafaryat-page-header">
                    <div className="flex items-center gap-4">
                        <div>
                            <h1 className="text-2xl font-bold text-gray-900">Productos</h1>
                            <p className="text-sm text-gray-500 mt-1">
                                Gestiona el catálogo de productos de la distribuidora
                            </p>
                        </div>
                    </div>
                    <div className="flex gap-2">
                        <Button variant="outline" asChild>
                            <Link href={`/products/labels${window.location.search}`}>
                                <Barcode className="h-4 w-4 mr-2" />
                                Etiquetas
                            </Link>
                        </Button>
                        <Button onClick={() => setModalOpen(true)}>
                            <Plus className="h-4 w-4 mr-2" />
                            Nuevo producto
                        </Button>
                    </div>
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
