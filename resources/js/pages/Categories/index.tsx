import { Head } from '@inertiajs/react'
import { Plus, Tag, GitCommit, ShieldCheck, ShieldAlert, Layers } from 'lucide-react'
import { useState, useMemo } from 'react'
import { Pagination } from '@/components/Pagination'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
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

            {/* Contenedor general con el mismo fondo y padding de laboratorios */}
            <div className="flex flex-col gap-6 p-8 bg-slate-50/60 h-full">

                {/* ── Encabezado Principal ──────────────── */}
                <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-6 pb-5 border-b border-slate-200/80 ">
                    <div className="flex items-center gap-4">
                        <span className="p-3 bg-gradient-to-br from-[#215de5]/10 to-indigo-600/10 text-[#215de5] rounded-2xl border border-blue-100 shadow-sm shrink-0 mt-0.5">
                            <Tag className="h-6 w-6 stroke-[2.5]" />
                        </span>
                        <div>
                            <h1 className="text-2xl font-bold tracking-tight text-slate-950">Categorías de Productos</h1>
                            <p className="text-xs text-slate-400 mt-0.5">
                                Clasificación estructural, jerarquías de catálogo y familias farmacológicas
                            </p>
                        </div>
                    </div>
                    <Button
                        onClick={() => setModalOpen(true)}
                        className="bg-primary hover:bg-primary/90 text-primary-foreground text-xs font-bold tracking-wide rounded-xl h-9 shadow-sm shrink-0"
                    >
                        <Plus className="h-4 w-4 mr-1.5" />
                        Nueva categoría
                    </Button>
                </div>

                {/* ── Grid de Alta Separación Visual ──────────────── */}
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start mt-2 h-full">

                    {/* 📦 SECCIÓN A: CATÁLOGO DE TABLA MODERNA (Ocupa la columna ancha izquierda) */}
                    <div className="lg:col-span-8 xl:col-span-9 bg-white h-full p-6 rounded-2xl border border-slate-200/60 shadow-sm">
                        <div>
                            <h2 className="text-sm font-bold text-slate-800 tracking-tight">Familias y Subclases</h2>
                            <p className="text-[11px] font-medium text-slate-400">Organización lógica para el control del Kardex</p>
                        </div>

                        <CategoriesTable
                            categories={categories.data}
                            onEdit={handleEdit}
                        />

                        <div className="pt-4 border-t border-slate-100">
                            <Pagination data={categories} />
                        </div>
                    </div>

                    {/* 📊 SECCIÓN B: PANEL ANALÍTICO DE JERARQUÍAS (Ocupa la columna lateral derecha) */}
                    <div className="lg:col-span-4 xl:col-span-3 space-y-4 lg:sticky lg:top-6">

                        {/* Tarjeta Ejecutiva del Resumen */}
                        <Card className="border-slate-200/80 shadow-md bg-white overflow-hidden rounded-2xl transition-all">
                            <CardHeader className="pb-3 text-white">
                                <CardTitle className="text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center gap-2">
                                    <Layers className="h-4 w-4 text-primary" />
                                    Resumen de Jerarquías
                                </CardTitle>
                                <CardDescription className="text-[11px] text-slate-400 font-medium">
                                    Métricas estructurales de la clasificación central
                                </CardDescription>
                            </CardHeader>

                            <CardContent className="space-y-4">
                                {/* Categorías Raíz */}
                                <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
                                    <div className="flex items-center gap-2.5 text-xs font-bold text-slate-600">
                                        <div className="p-1.5 rounded-lg bg-primary/10 text-primary">
                                            <Tag className="h-3.5 w-3.5" />
                                        </div>
                                        <span>Categorías Raíz</span>
                                    </div>
                                    <span className="text-sm font-bold text-slate-900 font-mono">{stats.roots}</span>
                                </div>

                                {/* Subcategorías Dependientes */}
                                <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
                                    <div className="flex items-center gap-2.5 text-xs font-bold text-slate-600">
                                        <div className="p-1.5 rounded-lg bg-slate-100 text-slate-500">
                                            <GitCommit className="h-3.5 w-3.5" />
                                        </div>
                                        <span>Subcategorías</span>
                                    </div>
                                    <span className="text-sm font-bold text-slate-900 font-mono">{stats.subcategories}</span>
                                </div>

                                {/* Categorías Activas */}
                                <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
                                    <div className="flex items-center gap-2.5 text-xs font-bold text-slate-600">
                                        <div className="p-1.5 rounded-lg bg-emerald-50 text-emerald-600">
                                            <ShieldCheck className="h-3.5 w-3.5" />
                                        </div>
                                        <span>Clases Activas</span>
                                    </div>
                                    <span className="text-sm font-bold text-emerald-600 font-mono">{stats.active}</span>
                                </div>

                                {/* Categorías Inactivas (Color Ámbar Corporativo) */}
                                <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
                                    <div className="flex items-center gap-2.5 text-xs font-bold text-slate-600">
                                        <div className="p-1.5 rounded-lg bg-amber-50 text-amber-600">
                                            <ShieldAlert className="h-3.5 w-3.5" />
                                        </div>
                                        <span>Clases Inactivas</span>
                                    </div>
                                    <span className="text-sm font-bold text-amber-600 font-mono">{stats.inactive}</span>
                                </div>

                                {/* Stock Global Mapeado */}
                                <div className="flex items-center justify-between pt-1">
                                    <div className="flex items-center gap-2.5 text-xs font-bold text-slate-600">
                                        <div className="p-1.5 rounded-lg bg-blue-50 text-blue-600">
                                            <Layers className="h-3.5 w-3.5" />
                                        </div>
                                        <span>Ítems Catalogados</span>
                                    </div>
                                    <span className="text-sm font-bold text-slate-900 font-mono">
                                        {stats.totalProducts} <span className="text-[10px] text-slate-400 font-sans font-normal">prods</span>
                                    </span>
                                </div>
                            </CardContent>
                        </Card>

                        {/* Caja Informativa de Reglas de Negocio */}
                        <div className="p-4 rounded-xl border border-dashed border-amber-200 bg-amber-50/40 text-[11px] leading-relaxed text-amber-800/90 font-medium">
                            <span className="font-bold text-amber-900 flex items-center gap-1 mb-1">
                                ⚠️ Impacto Operativo de Cierre
                            </span>
                            Desactivar una categoría o subcategoría provocará que los fármacos asociados queden ocultos en las búsquedas rápidas de los módulos de <span className="font-bold text-amber-700">Ingresos</span> y <span className="font-bold text-amber-700">Salidas</span>.
                        </div>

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