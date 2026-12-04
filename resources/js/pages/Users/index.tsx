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

export default function UsersIndex({ users, roles }: Props) {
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

            <div className="lafaryat-page">
                <div className="lafaryat-page-header">
                    <div>
                        <h1>Usuarios</h1>
                        <p>Cuentas de acceso. En lugar de eliminar, desactiva al usuario o ponle fecha de vencimiento.</p>
                    </div>
                    <Button onClick={() => setModalOpen(true)} className="h-9 text-xs font-semibold">
                        <Plus className="mr-1 size-4" /> Nuevo usuario
                    </Button>
                </div>

                <UsersTable users={users.data} onEdit={handleEdit} />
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
