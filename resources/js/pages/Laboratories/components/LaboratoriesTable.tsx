"use client"

import { useForm } from '@inertiajs/react'
import { MoreVertical, Pencil, Trash2, Mail, Phone, Building2, ShieldCheck, ShieldAlert, PackageCheck } from 'lucide-react'
import { useState } from 'react'
import { ConfirmDialog } from '@/components/ConfirmDialog'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
    DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import type { Laboratory } from '@/types'

interface Props {
    laboratories: Laboratory[]
    onEdit: (laboratory: Laboratory) => void
}

export function LaboratoriesTable({ laboratories, onEdit }: Props) {
    const [deleting, setDeleting] = useState<Laboratory | null>(null)
    const { delete: destroy, processing } = useForm()

    function handleDelete() {
        if (!deleting) {
            return
        }

        destroy(`/laboratories/${deleting.id}`, {
            onSuccess: () => setDeleting(null),
        })
    }

    if (laboratories.length === 0) {
        return (
            <div className="flex flex-col items-center justify-center py-20 bg-white border border-slate-100 rounded-2xl shadow-sm text-slate-400">
                <Building2 className="h-12 w-12 text-slate-300 stroke-1 mb-3 animate-pulse" />
                <p className="text-sm font-semibold">No hay laboratorios registrados en el sistema.</p>
            </div>
        )
    }

    return (
        <>
            {/* Reemplazamos la tabla plana por una rejilla responsiva ultra llamativa */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5 w-full">
                {laboratories.map((lab) => (
                    <div
                        key={lab.id}
                        className={`group relative bg-white border rounded-2xl  shadow-sm transition-all duration-300 hover:shadow-md hover:-translate-y-0.5 flex flex-col justify-between h-[260px] p-6 overflow-hidden ${lab.is_active
                            ? 'border-slate-100'
                            : 'border-slate-100 bg-slate-50/40 opacity-75'
                            }`}
                    >
                        {/* Indicador perimetral de Estado en la esquina superior */}
                        <div className="absolute top-0 right-0 w-24 h-24 overflow-hidden pointer-events-none">
                            <div className={`absolute top-2 right-2 w-2 h-2 rounded-full ring-4 ${lab.is_active ? 'bg-emerald-500 ring-emerald-50' : 'bg-slate-300 ring-slate-100'
                                }`} />
                        </div>

                        {/* Cabecera de la Tarjeta */}
                        <div className="space-y-3">
                            <div className="flex items-start justify-between gap-2">
                                <div className={`p-2.5 rounded-xl shrink-0 transition-colors ${lab.is_active
                                    ? 'bg-primary/5 text-primary group-hover:bg-primary group-hover:text-primary-foreground'
                                    : 'bg-slate-100 text-slate-400'
                                    }`}>
                                    <Building2 className="h-5 w-5" />
                                </div>

                                {/* Menú de acciones minimalista */}
                                <DropdownMenu>
                                    <DropdownMenuTrigger asChild>
                                        <Button variant="ghost" size="icon" className="h-8 w-8 text-slate-400 hover:text-slate-600 rounded-xl hover:bg-slate-50">
                                            <MoreVertical className="h-4 w-4" />
                                        </Button>
                                    </DropdownMenuTrigger>
                                    <DropdownMenuContent align="end" className="rounded-xl shadow-xl border-slate-100 min-w-[120px]">
                                        <DropdownMenuItem className="text-xs font-medium cursor-pointer" onClick={() => onEdit(lab)}>
                                            <Pencil className="h-3.5 w-3.5 mr-2 text-slate-400" />
                                            Editar Perfil
                                        </DropdownMenuItem>
                                        <DropdownMenuItem
                                            onClick={() => setDeleting(lab)}
                                            className="text-xs font-semibold text-rose-600 focus:text-rose-700 focus:bg-rose-50/50 cursor-pointer"
                                        >
                                            <Trash2 className="h-3.5 w-3.5 mr-2" />
                                            Eliminar
                                        </DropdownMenuItem>
                                    </DropdownMenuContent>
                                </DropdownMenu>
                            </div>

                            {/* Identificación Corporativa */}
                            <div className="space-y-0.5 min-w-0">
                                <h3 className="font-bold text-slate-900 text-base truncate tracking-tight group-hover:text-primary transition-colors" title={lab.name}>
                                    {lab.name}
                                </h3>
                                {lab.ruc ? (
                                    <p className="text-[10px] font-mono font-bold text-slate-400 tracking-wider">RUC: {lab.ruc}</p>
                                ) : (
                                    <p className="text-[10px] italic font-medium text-slate-300">Sin registro de RUC</p>
                                )}
                            </div>
                        </div>

                        {/* Canales Operativos de Contacto */}
                        <div className="space-y-1.5 py-2 border-t border-slate-50 mt-2">
                            {lab.contact_name && (
                                <p className="text-xs font-bold text-slate-700 truncate mb-1">
                                    <span className="text-slate-400 font-normal">Contacto:</span> {lab.contact_name}
                                </p>
                            )}

                            <div className="flex flex-col gap-1 text-slate-500 text-[11px] font-medium">
                                {lab.phone ? (
                                    <a href={`tel:${lab.phone}`} className="flex items-center gap-1.5 hover:text-primary transition-colors w-fit">
                                        <Phone className="h-3 w-3 text-slate-400" />
                                        {lab.phone}
                                    </a>
                                ) : null}
                                {lab.email ? (
                                    <a href={`mailto:${lab.email}`} className="flex items-center gap-1.5 hover:text-primary transition-colors truncate max-w-[220px] w-fit" title={lab.email}>
                                        <Mail className="h-3 w-3 text-slate-400" />
                                        {lab.email}
                                    </a>
                                ) : null}
                                {!lab.phone && !lab.email && (
                                    <p className="text-[11px] italic text-slate-300 font-medium">No registra canales de comunicación rápido.</p>
                                )}
                            </div>
                        </div>

                        {/* Pie de la Tarjeta con Badges Semánticos */}
                        <div className="flex items-center justify-between mt-3 pt-2 border-t border-slate-100/70">
                            {/* Contador de Catálogo Estilizado */}
                            <div className="flex items-center gap-1.5">
                                <PackageCheck className="h-3.5 w-3.5 text-slate-400" />
                                <span className="text-xs font-bold text-slate-800 font-mono">
                                    {lab.products_count ?? 0}
                                    <span className="text-[10px] font-sans font-medium text-slate-400 ml-1">ítems</span>
                                </span>
                            </div>

                            {/* Badge del Estado General */}
                            {lab.is_active ? (
                                <Badge className="bg-emerald-50 hover:bg-emerald-50 text-emerald-700 border-emerald-100 rounded-lg text-[10px] font-bold px-2 py-0.5 shadow-none flex items-center gap-1">
                                    <ShieldCheck className="h-3 w-3" /> ACTIVO
                                </Badge>
                            ) : (
                                <Badge className="bg-slate-50 hover:bg-slate-50 text-slate-400 border-slate-200 rounded-lg text-[10px] font-bold px-2 py-0.5 shadow-none flex items-center gap-1">
                                    <ShieldAlert className="h-3 w-3" /> INACTIVO
                                </Badge>
                            )}
                        </div>

                    </div>
                ))}
            </div>

            {/* Cuadro de diálogo de confirmación */}
            <ConfirmDialog
                open={!!deleting}
                onOpenChange={(open) => !open && setDeleting(null)}
                title="¿Remover laboratorio / proveedor?"
                description={`Estás por dar de baja a "${deleting?.name}" del catálogo central. Esta operación de auditoría crítica solo procederá si no cuenta con productos activos en el Kardex comercial.`}
                confirmLabel={processing ? 'Eliminando...' : 'Eliminar Registro'}
                variant="destructive"
                onConfirm={handleDelete}
            />
        </>
    )
}