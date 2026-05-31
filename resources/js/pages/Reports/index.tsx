import { Head } from '@inertiajs/react'
import { Package, BarChart3, ClipboardList, CalendarX, TrendingUp, AlertTriangle, FlaskConical } from 'lucide-react'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import type { SelectOption, PageProps } from '@/types'
import { ExpiringReport } from './components/ExpiringReport'
import { KardexReport } from './components/KardexReport'
import { LaboratoryReport } from './components/LaboratoryReport'
import { NoMovementReport } from './components/NoMovementReport'
import { SalesReport } from './components/SalesReport'
import { StockReport } from './components/StockReport'

interface Props extends PageProps {
    categories: SelectOption[]
    laboratories: SelectOption[]
    products: SelectOption[]
}

const TABS = [
    { value: 'stock', label: 'Stock Actual', icon: Package },
    { value: 'kardex', label: 'Kardex de Movimientos', icon: ClipboardList },
    { value: 'expiring', label: 'Próximos a Vencer', icon: CalendarX },
    { value: 'sales', label: 'Ventas y Salidas', icon: TrendingUp },
    { value: 'no-movement', label: 'Sin Rotación', icon: AlertTriangle },
    { value: 'laboratory', label: 'Laboratorios', icon: FlaskConical },
]

export default function ReportsIndex({ categories, laboratories, products }: Props) {
    return (
        <>
            <Head title="Centro de Reportes Analíticos" />

            <div className="flex flex-col gap-6 p-4 md:p-8 bg-slate-50/50 min-h-screen animate-in fade-in duration-300">
                {/* Header Principal */}
                <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-6 pb-5 border-b border-slate-200/80 ">
                    <div className="flex items-center gap-4">
                        <span className="p-3 bg-gradient-to-br from-[#215de5]/10 to-indigo-600/10 text-[#215de5] rounded-2xl border border-blue-100 shadow-sm shrink-0 mt-0.5">
                            <BarChart3 className="h-6 w-6 stroke-[2.5]" />
                        </span>
                        <div>
                            <h1 className="text-xl md:text-2xl font-bold text-slate-900 tracking-tight">Centro de Reportes</h1>
                            <p className="text-xs md:text-sm text-slate-500 mt-1">
                                Monitoree el estado de inventarios, audite flujos de caja, controle vencimientos e imprima estados listos para auditoría.
                            </p>
                        </div>
                    </div>
                </div>

                {/* Contenedor de Navegación de Reportes con Soporte Mobile Touch */}
                <Tabs defaultValue="stock" className="w-full space-y-6">

                    {/* Contenedor externo encargado del scroll horizontal sin romper el layout */}
                    <div className="w-full overflow-x-auto pb-2 -mb-2 scrollbar-none md:overflow-visible">
                        <TabsList className="inline-flex w-max md:w-auto min-w-full h-auto gap-1 bg-slate-200/50 p-1 rounded-xl border border-slate-200/60 shadow-xs">
                            {TABS.map(({ value, label, icon: Icon }) => (
                                <TabsTrigger
                                    key={value}
                                    value={value}
                                    className="flex items-center gap-2 text-xs font-medium px-4 py-2.5 rounded-lg text-slate-600 transition-all duration-200 data-[state=active]:bg-white data-[state=active]:text-[#215de5] data-[state=active]:shadow-xs whitespace-nowrap"
                                >
                                    <Icon className="h-4 w-4 stroke-[1.75] shrink-0" />
                                    <span>{label}</span>
                                </TabsTrigger>
                            ))}
                        </TabsList>
                    </div>

                    {/* Vistas Renderizables */}
                    <TabsContent value="stock" className="mt-0 focus-visible:outline-hidden">
                        <StockReport categories={categories} laboratories={laboratories} />
                    </TabsContent>

                    <TabsContent value="kardex" className="mt-0 focus-visible:outline-hidden">
                        <KardexReport products={products} />
                    </TabsContent>

                    <TabsContent value="expiring" className="mt-0 focus-visible:outline-hidden">
                        <ExpiringReport />
                    </TabsContent>

                    <TabsContent value="sales" className="mt-0 focus-visible:outline-hidden">
                        <SalesReport />
                    </TabsContent>

                    <TabsContent value="no-movement" className="mt-0 focus-visible:outline-hidden">
                        <NoMovementReport />
                    </TabsContent>

                    <TabsContent value="laboratory" className="mt-0 focus-visible:outline-hidden">
                        <LaboratoryReport laboratories={laboratories} />
                    </TabsContent>
                </Tabs>
            </div>
        </>
    )
}