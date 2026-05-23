import { Head } from '@inertiajs/react'
import { Plus } from 'lucide-react'
import { useState } from 'react'
import { Pagination } from '@/components/Pagination'
import { Button } from '@/components/ui/button'
import type { User, PaginatedData, PageProps } from '@/types'
import { UserFormModal } from './components/UserFormModal'
import { UsersTable } from './components/UsersTable'

interface Props extends PageProps {
    users: PaginatedData<User>
    filters: {
        search?: string
        role?: string
    }
    roles: { id: number; name: string }[]
}

export default function UsersIndex({ users, filters, roles }: Props) {
    const [modalOpen, setModalOpen] = useState(false)
    const [editing, setEditing] = useState<User | null>(null)

    function handleEdit(user: User) {
        setEditing(user)
        setModalOpen(true)
    }

    function handleCloseModal() {
        setModalOpen(false)
        setEditing(null)
    }

    return (
        <>
            <Head title="Usuarios" />

            <div className="flex flex-col gap-6 p-6">
                <div className="flex items-center justify-between">
                    <div>
                        <h1 className="text-2xl font-bold text-gray-900">Usuarios</h1>
                        <p className="text-sm text-gray-500 mt-1">
                            Gestiona los usuarios y sus roles en el sistema
                        </p>
                    </div>
                    <Button onClick={() => setModalOpen(true)}>
                        <Plus className="h-4 w-4 mr-2" />
                        Nuevo usuario
                    </Button>
                </div>

                <UsersTable
                    users={users.data}
                    onEdit={handleEdit}
                />

                <Pagination data={users} />
            </div>

            <UserFormModal
                open={modalOpen}
                onOpenChange={handleCloseModal}
                user={editing}
                roles={roles}
            />
        </>
    )
}