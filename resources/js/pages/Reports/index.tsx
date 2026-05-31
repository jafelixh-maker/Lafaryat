import { Head } from '@inertiajs/react'
import { Package, ClipboardList, CalendarX, TrendingUp, AlertTriangle, FlaskConical } from 'lucide-react'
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
    { value: 'stock', label: 'Stock', icon: Package },
    { value: 'kardex', label: 'Kardex', icon: ClipboardList },
    { value: 'expiring', label: 'Por vencer', icon: CalendarX },
    { value: 'sales', label: 'Ventas', icon: TrendingUp },
    { value: 'no-movement', label: 'Sin rotación', icon: AlertTriangle },
    { value: 'laboratory', label: 'Laboratorios', icon: FlaskConical },
]

export default function ReportsIndex({ categories, laboratories, products }: Props) {
    return (
        <>
            <Head title="Reportes" />

            <div className="flex flex-col gap-5 p-6">
                <div>
                    <h1 className="text-2xl font-bold text-gray-900">Reportes</h1>
                    <p className="text-sm text-gray-500 mt-1">
                        Vista previa en pantalla y exportación a PDF o Excel
                    </p>
                </div>

                <Tabs defaultValue="stock">
                    <TabsList className="flex w-full h-auto flex-wrap gap-1 bg-gray-100 p-1 rounded-lg">
                        {TABS.map(({ value, label, icon: Icon }) => (
                            <TabsTrigger
                                key={value}
                                value={value}
                                className="flex items-center gap-1.5 text-xs px-3 py-1.5"
                            >
                                <Icon className="h-3.5 w-3.5" />
                                {label}
                            </TabsTrigger>
                        ))}
                    </TabsList>

                    <TabsContent value="stock" className="mt-4">
                        <StockReport categories={categories} laboratories={laboratories} />
                    </TabsContent>

                    <TabsContent value="kardex" className="mt-4">
                        <KardexReport products={products} />
                    </TabsContent>

                    <TabsContent value="expiring" className="mt-4">
                        <ExpiringReport />
                    </TabsContent>

                    <TabsContent value="sales" className="mt-4">
                        <SalesReport />
                    </TabsContent>

                    <TabsContent value="no-movement" className="mt-4">
                        <NoMovementReport />
                    </TabsContent>

                    <TabsContent value="laboratory" className="mt-4">
                        <LaboratoryReport laboratories={laboratories} />
                    </TabsContent>
                </Tabs>
            </div>
        </>
    )
}