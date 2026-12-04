import { Head } from '@inertiajs/react'
import { Plus } from 'lucide-react'
import { useState, useMemo } from 'react'
import { Pagination } from '@/components/Pagination'
import { Button } from '@/components/ui/button'
import type { Laboratory, PaginatedData, PageProps } from '@/types'
import { LaboratoryFormModal } from './components/LaboratoriesFormModal'
import { LaboratoriesTable } from './components/LaboratoriesTable'

interface Props extends PageProps {
    laboratories: PaginatedData<Laboratory>
}

export default function LaboratoriesIndex({ laboratories }: Props) {
    const [modalOpen, setModalOpen] = useState(false)
    const [editing, setEditing] = useState<Laboratory | null>(null)

    function handleEdit(laboratory: Laboratory) {
        setEditing(laboratory)
        setModalOpen(true)
    }

    function handleCloseModal() {
        setModalOpen(false)
        setEditing(null)
    }

    // Cálculos dinámicos para el resumen de cobertura
    const stats = useMemo(() => {
        const total = laboratories.data.length
        const active = laboratories.data.filter(l => l.is_active).length
        const inactive = total - active // Cuántos están desactivados
        const totalProducts = laboratories.data.reduce((sum, l) => sum + (l.products_count ?? 0), 0)

        return { total, active, inactive, totalProducts }
    }, [laboratories])

    return (
        <>
            <Head title="Laboratorios" />

            <div className="lafaryat-page">
                <div className="lafaryat-page-header">
                    <div>
                        <h1>Laboratorios</h1>
                        <p>
                            {stats.total} laboratorios · {stats.active} activos
                            {stats.inactive > 0 && ` · ${stats.inactive} inactivos`} · {stats.totalProducts} productos
                        </p>
                    </div>
                    <Button onClick={() => setModalOpen(true)} className="h-9 text-xs font-semibold">
                        <Plus className="mr-1.5 size-4" />
                        Nuevo laboratorio
                    </Button>
                </div>

                <LaboratoriesTable laboratories={laboratories.data} onEdit={handleEdit} />
                <Pagination data={laboratories} />
            </div>

            <LaboratoryFormModal
                open={modalOpen}
                onOpenChange={handleCloseModal}
                laboratory={editing}
            />
        </>
    )
}
