import { Head } from '@inertiajs/react'
import { Plus } from 'lucide-react'
import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Pagination } from '@/components/ui/Pagination'
import type { Category, PaginatedData, SelectOption, PageProps } from '@/types'
import { CategoriesTable } from './components/CategoriesTable'
import { CategoryFormModal } from './components/CategoryFormModal'

interface Props extends PageProps {
    categories: PaginatedData<Category>
    parentOptions: SelectOption[]
}


export default function CategoriesIndex({ categories, parentOptions }: Props) {
    const [modalOpen, setModalOpen] = useState(false)
    const [editing, setEditing] = useState<Category | null>(null)

    function handleEdit(category: Category) {
        setEditing(category)
        setModalOpen(true)
    }

    function handleCloseModal() {
        setModalOpen(false)
        setEditing(null)
    }

    return (
        <>
            <Head title="Categorías" />

            <div className="flex flex-col gap-6 p-6">
                {/* Header */}
                <div className="flex items-center justify-between">
                    <div>
                        <h1 className="text-2xl font-bold text-gray-900">Categorías</h1>
                        <p className="text-sm text-gray-500 mt-1">
                            Gestiona las categorías y subcategorías de productos
                        </p>
                    </div>
                    <Button onClick={() => setModalOpen(true)}>
                        <Plus className="h-4 w-4 mr-2" />
                        Nueva categoría
                    </Button>
                </div>

                {/* Tabla */}
                <CategoriesTable
                    categories={categories.data}
                    onEdit={handleEdit}
                />

                {/* Paginación */}
                <Pagination data={categories} />
            </div>

            {/* Modal crear / editar */}
            <CategoryFormModal
                open={modalOpen}
                onOpenChange={handleCloseModal}
                category={editing}
                parentOptions={parentOptions}
            />
        </>
    )
}