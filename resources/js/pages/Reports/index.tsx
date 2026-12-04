import { Head } from '@inertiajs/react'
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
    { value: 'sales', label: 'Salidas' },
    { value: 'stock', label: 'Stock actual' },
    { value: 'kardex', label: 'Kardex' },
    { value: 'expiring', label: 'Por vencer' },
    { value: 'no-movement', label: 'Sin rotación' },
    { value: 'laboratory', label: 'Laboratorios' },
]

export default function ReportsIndex({ categories, laboratories, products }: Props) {
    return (
        <>
            <Head title="Reportes" />

            <div className="lafaryat-page animate-in fade-in duration-300">
                {/* Header Principal */}
                <div className="lafaryat-page-header">
                    <div className="flex items-center gap-4">
                        <div>
                            <h1 className="text-xl md:text-2xl font-bold text-slate-900 tracking-tight">Reportes</h1>
                            <p className="text-xs md:text-sm text-slate-500 mt-1">
                                Salidas, stock, kardex y vencimientos. Al abrir cada reporte se carga el día de hoy.
                            </p>
                        </div>
                    </div>
                </div>

                {/* Contenedor de Navegación de Reportes con Soporte Mobile Touch */}
                <Tabs defaultValue="sales" className="w-full space-y-3">

                    {/* Contenedor externo encargado del scroll horizontal sin romper el layout */}
                    <div className="w-full overflow-x-auto pb-2 -mb-2 scrollbar-none md:overflow-visible">
                        <TabsList className="inline-flex w-max md:w-auto min-w-full h-auto gap-1 bg-white p-1 rounded-lg border border-[#004f7d]/10">
                            {TABS.map(({ value, label }) => (
                                <TabsTrigger
                                    key={value}
                                    value={value}
                                    className="flex items-center gap-2 whitespace-nowrap rounded-md px-4 py-2 text-[13px] font-medium text-slate-600 transition-colors data-[state=active]:bg-[#004f7d] data-[state=active]:text-white"
                                >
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
