"use client"

import { useForm } from '@inertiajs/react'
import { MoreHorizontal, Pencil, Trash2, KeyRound, User, ClipboardCheck, Fingerprint, CalendarDays } from 'lucide-react'
import { useState } from 'react'
import { ConfirmDialog } from '@/components/ConfirmDialog'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
    DropdownMenu, DropdownMenuContent, DropdownMenuItem,
    DropdownMenuSeparator, DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import type { User as UserType } from '@/types'

interface Props {
    users: UserType[]
    onEdit: (user: UserType) => void
}

const ROLE_CONFIG: Record<string, { label: string; className: string; color: string; capabilities: string[] }> = {
    super_admin: {
        label: 'Super Admin',
        className: 'bg-indigo-50 text-indigo-700 border-indigo-100',
        color: 'bg-indigo-600 text-white',
        capabilities: ['Todo el sistema', 'Auditoría', 'Seguridad']
    },
    admin: {
        label: 'Administrador',
        className: 'bg-primary/10 text-primary border-primary/20',
        color: 'bg-primary text-primary-foreground',
        capabilities: ['Kardex', 'Ajustes', 'Reportes']
    },
    employee: {
        label: 'Personal Almacén',
        className: 'bg-emerald-50 text-emerald-700 border-emerald-100',
        color: 'bg-emerald-600 text-white',
        capabilities: ['Despachos', 'Ingresos', 'Ver Lotes']
    },
}

export function UsersTable({ users, onEdit }: Props) {
    const [deleting, setDeleting] = useState<UserType | null>(null)
    const [resetting, setResetting] = useState<UserType | null>(null)
    const [tempPassword, setTempPassword] = useState<string | null>(null)
    const { delete: destroy, patch, processing } = useForm()

    function handleDelete() {
        if (!deleting) {
            return
        }

        destroy(`/users/${deleting.id}`, {
            onSuccess: () => setDeleting(null),
        })
    }

    function handleResetPassword() {
        if (!resetting) {
            return
        }

        patch(`/users/${resetting.id}/reset-password`, {
            onSuccess: (page) => {
                const flash = (page.props as { flash?: { success?: string } }).flash

                if (flash?.success) {
                    const match = flash.success.match(/:\s*(\S+)$/)

                    if (match) {

                        setTempPassword(match[1])
                    }
                }

                setResetting(null)
            },
        })
    }

    // Función auxiliar para renderizar las iniciales del avatar
    const getInitials = (name: string) => {
        return name
            .split(' ')
            .map((n) => n[0])
            .slice(0, 2)
            .join('')
            .toUpperCase()
    }

    if (users.length === 0) {
        return (
            <div className="flex flex-col items-center justify-center py-20 bg-white border border-slate-100 rounded-2xl shadow-sm text-slate-400">
                <User className="h-12 w-12 text-slate-300 stroke-1 mb-3 animate-pulse" />
                <p className="text-sm font-semibold">No hay usuarios registrados en el sistema.</p>
            </div>
        )
    }

    return (
        <>
            {/* Grid Responsivo de Tarjetas de Identidad */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5 w-full">
                {users.map((u) => {
                    const config = ROLE_CONFIG[u.role ?? ''] ?? {
                        label: u.role ?? 'Operador',
                        className: 'bg-slate-50 text-slate-500 border-slate-200',
                        color: 'bg-slate-500 text-white',
                        capabilities: ['Permisos mínimos']
                    }
                    const isSuperAdmin = u.role === 'super_admin'

                    return (
                        <div
                            key={u.id}
                            className="group relative bg-white border border-slate-100 rounded-2xl p-5 shadow-sm transition-all duration-300 hover:shadow-md hover:-translate-y-0.5 flex flex-col justify-between h-[270px]"
                        >
                            {/* Bloque Superior: Avatar y Acciones */}
                            <div className="space-y-3.5">
                                <div className="flex items-start justify-between">
                                    {/* Avatar con Iniciales Estilizado */}
                                    <div className={`relative w-11 h-11 rounded-xl flex items-center justify-center font-mono font-black text-xs tracking-wider shadow-inner shrink-0 ${config.color}`}>
                                        {getInitials(u.name)}
                                        {/* Punto de Estado Conexión */}
                                        <div className="absolute -bottom-1 -right-1 w-3 h-3 rounded-full bg-emerald-500 border-2 border-white ring-1 ring-emerald-100" />
                                    </div>

                                    {/* Menú de Acciones Shadcn */}
                                    <DropdownMenu>
                                        <DropdownMenuTrigger asChild>
                                            <Button variant="ghost" size="icon" className="h-8 w-8 text-slate-400 hover:text-slate-600 rounded-xl hover:bg-slate-50">
                                                <MoreHorizontal className="h-4 w-4" />
                                            </Button>
                                        </DropdownMenuTrigger>
                                        <DropdownMenuContent align="end" className="rounded-xl shadow-xl border-slate-100 min-w-[150px]">
                                            <DropdownMenuItem className="text-xs font-medium cursor-pointer" onClick={() => onEdit(u)}>
                                                <Pencil className="h-3.5 w-3.5 mr-2 text-slate-400" />
                                                Editar Perfil
                                            </DropdownMenuItem>
                                            <DropdownMenuItem className="text-xs font-medium cursor-pointer text-amber-600 focus:text-amber-700 focus:bg-amber-50/40" onClick={() => setResetting(u)}>
                                                <KeyRound className="h-3.5 w-3.5 mr-2" />
                                                Resetear Clave
                                            </DropdownMenuItem>
                                            {!isSuperAdmin && (
                                                <>
                                                    <DropdownMenuSeparator className="border-slate-50" />
                                                    <DropdownMenuItem
                                                        onClick={() => setDeleting(u)}
                                                        className="text-xs font-semibold text-rose-600 focus:text-rose-700 focus:bg-rose-50/50 cursor-pointer"
                                                    >
                                                        <Trash2 className="h-3.5 w-3.5 mr-2" />
                                                        Revocar Acceso
                                                    </DropdownMenuItem>
                                                </>
                                            )}
                                        </DropdownMenuContent>
                                    </DropdownMenu>
                                </div>

                                {/* Identificación de Usuario */}
                                <div className="space-y-0.5 min-w-0">
                                    <h3 className="font-bold text-slate-900 text-sm tracking-tight truncate group-hover:text-primary transition-colors" title={u.name}>
                                        {u.name}
                                    </h3>
                                    <p className="text-xs text-slate-400 font-medium truncate" title={u.email ?? undefined}>
                                        @{u.username}{u.email ? ` · ${u.email}` : ''}
                                    </p>
                                </div>
                            </div>

                            {/* Bloque Central: Visualización de Micro-permisos */}
                            <div className="space-y-1.5 py-3 border-t border-b border-slate-100/80 my-2">
                                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1">
                                    <Fingerprint className="h-3 w-3 text-slate-400" /> Permisos del Operador
                                </p>
                                <div className="flex flex-wrap gap-1">
                                    {config.capabilities.map((cap, idx) => (
                                        <span
                                            key={idx}
                                            className="text-[10px] font-semibold text-slate-600 bg-slate-50 border border-slate-150 rounded px-1.5 py-0.5"
                                        >
                                            {cap}
                                        </span>
                                    ))}
                                </div>
                            </div>

                            {/* Bloque Inferior: Rol y Fecha de Registro */}
                            <div className="flex items-center justify-between mt-1 text-[11px] font-medium text-slate-400">
                                <div className="flex items-center gap-1 font-semibold">
                                    <CalendarDays className="h-3 w-3 text-slate-400" />
                                    <span>Alta: {new Date(u.created_at ?? '').toLocaleDateString('es-PE', { year: '2-digit', month: '2-digit', day: '2-digit' })}</span>
                                </div>

                                <Badge variant="outline" className={`text-[10px] font-bold rounded-lg px-2 py-0.5 tracking-wide shadow-none ${config.className}`}>
                                    {config.label.toUpperCase()}
                                </Badge>
                            </div>

                        </div>
                    )
                })}
            </div>

            {/* Confirmar eliminación */}
            <ConfirmDialog
                open={!!deleting}
                onOpenChange={(open) => !open && setDeleting(null)}
                title="¿Revocar acceso al operador?"
                description={`Estás por eliminar la cuenta de "${deleting?.name}". Esto bloqueará de inmediato sus permisos en la plataforma y registrará sus acciones pasadas bajo trazabilidad histórica fija.`}
                confirmLabel={processing ? 'Eliminando...' : 'Eliminar Operador'}
                variant="destructive"
                onConfirm={handleDelete}
            />

            {/* Confirmar reset de contraseña */}
            <ConfirmDialog
                open={!!resetting}
                onOpenChange={(open) => !open && setResetting(null)}
                title="¿Blanquear credenciales de seguridad?"
                description={`Se forzará una contraseña temporal para "${resetting?.name}". El sistema requerirá que la compartas de manera externa para restaurar su sesión.`}
                confirmLabel={processing ? 'Procesando...' : 'Confirmar Reset'}
                variant="default"
                onConfirm={handleResetPassword}
            />

            {/* Modal Premium con contraseña temporal */}
            {tempPassword && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/40 backdrop-blur-sm animate-fadeIn">
                    <div className="bg-white border border-slate-100 rounded-2xl shadow-2xl p-6 max-w-sm w-full mx-4 space-y-4 animate-scaleUp">
                        <div className="flex items-center gap-2 text-amber-600 font-bold text-sm uppercase tracking-wider">
                            <KeyRound className="h-4 w-4" /> Credencial Temporal
                        </div>
                        <div className="space-y-1">
                            <h3 className="text-base font-bold text-slate-900">Llave de Acceso Generada</h3>
                            <p className="text-xs text-slate-400 font-medium leading-relaxed">
                                Copia el token de seguridad inferior. Por motivos de protección criptográfica, este código solo se renderizará una única vez.
                            </p>
                        </div>
                        <div className="bg-slate-50 border border-slate-100 rounded-xl px-4 py-3 text-center">
                            <span className="font-mono text-xl font-black text-primary tracking-widest selection:bg-primary/20">
                                {tempPassword}
                            </span>
                        </div>
                        <Button
                            className="w-full bg-primary hover:bg-primary/90 text-primary-foreground font-bold text-xs tracking-wide rounded-xl h-10 shadow-md flex items-center justify-center gap-1.5"
                            onClick={() => {
                                navigator.clipboard.writeText(tempPassword)
                                setTempPassword(null)
                            }}
                        >
                            <ClipboardCheck className="h-4 w-4" />
                            Copiar al Portapapeles y Cerrar
                        </Button>
                    </div>
                </div>
            )}
        </>
    )
}