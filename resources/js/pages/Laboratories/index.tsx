import { Head } from '@inertiajs/react'
import { Plus, Building2, Activity, ShieldCheck, ShieldAlert, Layers, FlaskConical } from 'lucide-react'
import { useState, useMemo } from 'react'
import { Pagination } from '@/components/Pagination'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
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
            <Head title="Laboratorios / Proveedores" />

            {/* Fondo de contraste general para separar todo del layout global */}
            <div className="flex flex-col gap-6 p-8 h-full">

                {/* ── Encabezado Principal ──────────────── */}
                <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-6 pb-5 border-b border-slate-200/80 ">
                    <div className="flex items-center gap-4">
                        <span className="p-3 bg-gradient-to-br from-[#215de5]/10 to-indigo-600/10 text-[#215de5] rounded-2xl border border-blue-100 shadow-sm shrink-0 mt-0.5">
                            <FlaskConical className="h-6 w-6 stroke-[2.5]" />
                        </span>
                        <div>
                            <h1 className="text-2xl font-bold tracking-tight text-slate-950">Laboratorios / Proveedores</h1>
                            <p className="text-xs  text-slate-400 mt-0.5">
                                Gestión de firmas comerciales, estados operativos y trazabilidad de marcas
                            </p>
                        </div>
                    </div>
                    <Button
                        onClick={() => setModalOpen(true)}
                        className="bg-primary hover:bg-primary/90 text-primary-foreground text-xs font-bold tracking-wide rounded-xl h-9 shadow-sm shrink-0"
                    >
                        <Plus className="h-4 w-4 mr-1.5" />
                        Nuevo laboratorio
                    </Button>
                </div>

                {/* ── Grid Asimétrico con alta separación visual ──────────────── */}
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start h-full mt-2">

                    {/* 📦 SECCIÓN A: CATÁLOGO DE TARJETAS (Ocupa 8 columnas en LG, 9 en XL) */}
                    <div className="lg:col-span-8 xl:col-span-9 space-y-6 bg-white h-full p-6 rounded-2xl border border-slate-200/60 shadow-sm">
                        <div>
                            <h2 className="text-sm font-bold text-slate-800 tracking-tight">Registros Disponibles</h2>
                            <p className="text-[11px] font-medium text-slate-400">Listado interactivo de entidades comerciales</p>
                        </div>

                        <LaboratoriesTable
                            laboratories={laboratories.data}
                            onEdit={handleEdit}
                        />

                        <div className="pt-4 border-t border-slate-100">
                            <Pagination data={laboratories} />
                        </div>
                    </div>

                    {/* 📊 SECCIÓN B: PANEL ANALÍTICO DE COBERTURA (Ocupa el resto del espacio) */}
                    <div className="lg:col-span-4 xl:col-span-3 space-y-4 lg:sticky lg:top-6">

                        {/* Tarjeta de Resumen */}
                        <Card className="border-slate-200/80 shadow-md bg-white overflow-hidden rounded-2xl transition-all">
                            <CardHeader className="pb-3  text-white">
                                <CardTitle className="text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center gap-2">
                                    <Activity className="h-4 w-4 text-primary" />
                                    Resumen de Cobertura
                                </CardTitle>
                                <CardDescription className="text-[11px] text-slate-400 font-medium">
                                    Métricas en tiempo real del catálogo comercial
                                </CardDescription>
                            </CardHeader>

                            <CardContent className="pt-5 space-y-4">
                                {/* Total Registrados */}
                                <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
                                    <div className="flex items-center gap-2.5 text-xs font-bold text-slate-600">
                                        <div className="p-1.5 rounded-lg bg-slate-50 text-slate-500">
                                            <Building2 className="h-3.5 w-3.5" />
                                        </div>
                                        <span>Total Proveedores</span>
                                    </div>
                                    <span className="text-sm font-bold text-slate-900 font-mono">{stats.total}</span>
                                </div>

                                {/* Firmas Activas */}
                                <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
                                    <div className="flex items-center gap-2.5 text-xs font-bold text-slate-600">
                                        <div className="p-1.5 rounded-lg bg-emerald-50 text-emerald-600">
                                            <ShieldCheck className="h-3.5 w-3.5" />
                                        </div>
                                        <span>Firmas Activas</span>
                                    </div>
                                    <span className="text-sm font-bold text-emerald-600 font-mono">{stats.active}</span>
                                </div>

                                {/* Firmas Inactivas (NUEVO: Color Ámbar corporativo llamativo) */}
                                <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
                                    <div className="flex items-center gap-2.5 text-xs font-bold text-slate-600">
                                        <div className="p-1.5 rounded-lg bg-amber-50 text-amber-600">
                                            <ShieldAlert className="h-3.5 w-3.5" />
                                        </div>
                                        <span>Firmas Inactivas</span>
                                    </div>
                                    <span className="text-sm font-bold text-amber-600 font-mono">{stats.inactive}</span>
                                </div>

                                {/* Productos Vinculados */}
                                <div className="flex items-center justify-between pt-1">
                                    <div className="flex items-center gap-2.5 text-xs font-bold text-slate-600">
                                        <div className="p-1.5 rounded-lg bg-primary/10 text-primary">
                                            <Layers className="h-3.5 w-3.5" />
                                        </div>
                                        <span>Fármacos Vinculados</span>
                                    </div>
                                    <span className="text-sm font-bold text-slate-900 font-mono">{stats.totalProducts} <span className="text-[10px] text-slate-400">uds.</span></span>
                                </div>
                            </CardContent>
                        </Card>

                        {/* Bloque Informativo de Auditoría */}
                        <div className="p-4 rounded-xl border border-dashed border-amber-200 bg-amber-50/40 text-[11px] leading-relaxed text-amber-800/90 font-medium">
                            <span className="font-bold text-amber-900 flex items-center gap-1 mb-1">
                                ⚠️ Control de Catálogo Activo
                            </span>
                            Las firmas comerciales en estado <span className="font-bold text-amber-700">Inactivo</span> bloquean automáticamente el ingreso de nuevas guías de remisión y lotes en el Kardex hasta regularizar su situación.
                        </div>

                    </div>

                </div>
            </div>

            <LaboratoryFormModal
                open={modalOpen}
                onOpenChange={handleCloseModal}
                laboratory={editing}
            />
        </>
    )
}