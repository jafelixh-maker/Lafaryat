import { Head } from '@inertiajs/react'
import { Plus } from 'lucide-react'
import { useState } from 'react'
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

    return (
        <>
            <Head title="Laboratorios / Proveedores" />

            <div className="flex flex-col gap-6 p-6">
                <div className="flex items-center justify-between">
                    <div>
                        <h1 className="text-2xl font-bold text-gray-900">Laboratorios / Proveedores</h1>
                        <p className="text-sm text-gray-500 mt-1">
                            Gestiona los laboratorios y proveedores de productos
                        </p>
                    </div>
                    <Button onClick={() => setModalOpen(true)}>
                        <Plus className="h-4 w-4 mr-2" />
                        Nuevo laboratorio
                    </Button>
                </div>

                <LaboratoriesTable
                    laboratories={laboratories.data}
                    onEdit={handleEdit}
                />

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