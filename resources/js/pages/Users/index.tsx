"use client"

import { Head } from '@inertiajs/react'
import { Plus, Users, ShieldAlert, KeyRound, UserCog } from 'lucide-react'
import { useState, useMemo } from 'react'
import { Pagination } from '@/components/Pagination'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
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

    // Pequeño análisis rápido para mostrar el contador de personal en la parte superior
    const userStats = useMemo(() => {
        const total = users.data.length
        const superAdmins = users.data.filter(u => u.role === 'super_admin').length
        const admins = users.data.filter(u => u.role === 'admin').length
        const employees = users.data.filter(u => u.role === 'employee').length

        return { total, superAdmins, admins, employees }
    }, [users])

    return (
        <>
            <Head title="Gestión de Usuarios" />

            {/* Contenedor general con el fondo suave e identidad corporativa de la app */}
            <div className="flex flex-col gap-6 p-8 bg-slate-50/60 min-h-screen">

                {/* ── Encabezado Principal Ejecutivos ──────────────── */}
                <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-6 pb-5 border-b border-slate-200/80 ">
                    <div className="flex items-center gap-4">
                        <span className="p-3 bg-gradient-to-br from-[#215de5]/10 to-indigo-600/10 text-[#215de5] rounded-2xl border border-blue-100 shadow-sm shrink-0 mt-0.5">
                            <UserCog className="h-6 w-6 stroke-[2.5]" />
                        </span>
                        <div>
                            <h1 className="text-2xl font-bold tracking-tight text-slate-950">Usuarios / Personal</h1>
                            <p className="text-xs font-semibold text-slate-400 mt-0.5">
                                Control de accesos, asignación de privilegios de seguridad y auditoría de cuentas
                            </p>
                        </div>
                    </div>
                    <Button
                        onClick={() => setModalOpen(true)}
                        className="bg-primary hover:bg-primary/90 text-primary-foreground text-xs font-bold tracking-wide rounded-xl h-9 shadow-sm shrink-0"
                    >
                        <Plus className="h-4 w-4 mr-1.5" />
                        Nuevo usuario
                    </Button>
                </div>

                {/* ── Barra Superior de Estado Rápido (Limpia el espacio visual) ──────────────── */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 w-full">
                    <Card className="border-slate-100 shadow-sm bg-white rounded-xl">
                        <CardContent className="px-4 flex items-center gap-3">
                            <div className="p-2 rounded-lg bg-primary/5 text-primary shrink-0">
                                <Users className="h-4 w-4" />
                            </div>
                            <div>
                                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Total Personal</p>
                                <p className="text-base font-black text-slate-800 font-mono mt-0.5">{userStats.total}</p>
                            </div>
                        </CardContent>
                    </Card>

                    <Card className="border-slate-100 shadow-sm bg-white rounded-xl">
                        <CardContent className="px-4 flex items-center gap-3">
                            <div className="p-2 rounded-lg bg-indigo-50 text-indigo-600 shrink-0">
                                <ShieldAlert className="h-4 w-4" />
                            </div>
                            <div>
                                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Super Admins</p>
                                <p className="text-base font-black text-indigo-600 font-mono mt-0.5">{userStats.superAdmins}</p>
                            </div>
                        </CardContent>
                    </Card>

                    <Card className="border-slate-100 shadow-sm bg-white rounded-xl">
                        <CardContent className="px-4 flex items-center gap-3">
                            <div className="p-2 rounded-lg bg-primary/5 text-primary shrink-0">
                                <KeyRound className="h-4 w-4" />
                            </div>
                            <div>
                                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Administradores</p>
                                <p className="text-base font-black text-slate-800 font-mono mt-0.5">{userStats.admins}</p>
                            </div>
                        </CardContent>
                    </Card>

                    <Card className="border-slate-100 shadow-sm bg-white rounded-xl">
                        <CardContent className="px-4 flex items-center gap-3">
                            <div className="p-2 rounded-lg bg-emerald-50 text-emerald-600 shrink-0">
                                <Users className="h-4 w-4" />
                            </div>
                            <div>
                                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Empleados</p>
                                <p className="text-base font-black text-emerald-600 font-mono mt-0.5">{userStats.employees}</p>
                            </div>
                        </CardContent>
                    </Card>
                </div>

                {/* ── Grid Principal de Tarjetas de Perfil (Ocupa todo el ancho disponible) ──────────────── */}
                <div className="space-y-4 w-full">
                    <UsersTable
                        users={users.data}
                        onEdit={handleEdit}
                    />

                    {/* Bloque de Paginación Fluido alineado a las tarjetas */}
                    <div className="pt-2">
                        <Pagination data={users} />
                    </div>
                </div>

            </div>

            {/* Modal para Crear o Editar los parámetros del Operador */}
            <UserFormModal
                open={modalOpen}
                onOpenChange={handleCloseModal}
                user={editing}
                roles={roles}
            />
        </>
    )
}