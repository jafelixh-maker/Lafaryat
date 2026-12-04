import { Head } from '@inertiajs/react'
import { Plus } from 'lucide-react'
import { useState, useMemo } from 'react'
import { Pagination } from '@/components/Pagination'
import { Button } from '@/components/ui/button'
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

    // Análisis métrico en tiempo real de la estructura de árbol de productos
    const stats = useMemo(() => {
        const total = categories.data.length
        const roots = categories.data.filter(c => !c.parent).length
        const subcategories = categories.data.filter(c => !!c.parent).length
        const active = categories.data.filter(c => c.is_active).length
        const inactive = total - active // Conteo exacto de categorías desactivadas
        const totalProducts = categories.data.reduce((sum, c) => sum + (c.products_count ?? 0), 0)

        return { total, roots, subcategories, active, inactive, totalProducts }
    }, [categories])

    return (
        <>
            <Head title="Categorías" />

            <div className="lafaryat-page">
                <div className="lafaryat-page-header">
                    <div>
                        <h1>Categorías</h1>
                        <p>
                            {stats.roots} categorías · {stats.subcategories} subcategorías · {stats.totalProducts} productos
                            {stats.inactive > 0 && ` · ${stats.inactive} inactivas`}
                        </p>
                    </div>
                    <Button onClick={() => setModalOpen(true)} className="h-9 text-xs font-semibold">
                        <Plus className="mr-1.5 size-4" />
                        Nueva categoría
                    </Button>
                </div>

                <div className="rounded-lg border border-[#004f7d]/10 bg-white p-3 dark:bg-[#13222f]">
                    <CategoriesTable categories={categories.data} onEdit={handleEdit} />
                    <div className="border-t border-slate-100 pt-3 dark:border-white/10">
                        <Pagination data={categories} />
                    </div>
                </div>
            </div>

            <CategoryFormModal
                open={modalOpen}
                onOpenChange={handleCloseModal}
                category={editing}
                parentOptions={parentOptions}
            />
        </>
    )
}
