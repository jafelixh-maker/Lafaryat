import { Head, router } from '@inertiajs/react'
import {
    Package, AlertTriangle, CalendarX, DollarSign, Layers,
} from 'lucide-react'
import { useState } from 'react'
import type { PageProps, Product, Batch, StockMovement } from '@/types'
import { AlertsPanel } from './components/Alertspanel'
import { BatchesCalendar } from './components/Batchescalendar'
import { CriticalStockChart } from './components/Criticalstockchart'
import { EntriesVsDeparturesChart } from './components/Entriesvsdepartureschart'
import { KpiCard } from './components/Kpicard'
import { SalesByWeekdayChart } from './components/Salesbyweekdaychart'
import { TopProductsChart } from './components/Topproductschart'

interface Kpis {
    total_products: number
    low_stock_count: number
    out_of_stock_count: number
    expiring_count: number
    entries_in_period: number
    departures_in_period: number
    sales_in_period: number
}

interface BatchStats {
    active: number
    expiring: number
    expired: number
    depleted: number
}

interface ExpiringCalendarItem {
    date: string
    count: number
    batches: { id: number; batch_number: string; product_name: string; quantity: number }[]
}

interface Props extends PageProps {
    period: string
    kpis: Kpis
    charts: {
        entries_vs_departures: any[]
        sales_by_weekday: any[]
        top_products: any[]
        critical_stock: any[]
    }
    batchStats: BatchStats
    expiringCalendar: ExpiringCalendarItem[]
    lowStockProducts: Product[]
    expiringBatches: Batch[]
    recentMovements: StockMovement[]
}

const PERIOD_OPTIONS = [
    { value: '1month', label: 'Último mes' },
    { value: '3months', label: '3 meses' },
    { value: '6months', label: '6 meses' },
    { value: 'year', label: 'Este año' },
]

export default function Dashboard({
    period, kpis, charts, batchStats,
    expiringCalendar, lowStockProducts, expiringBatches, recentMovements,
}: Props) {
    const [selectedPeriod, setSelectedPeriod] = useState(period)

    function handlePeriodChange(p: string) {
        setSelectedPeriod(p)
        router.get('/', { period: p }, { preserveState: true, replace: true })
    }

    const currentMonth = new Date().toLocaleDateString('es-PE', {
        month: 'long', year: 'numeric',
    })

    return (
        <>
            <Head title="Dashboard" />

            <div className="flex flex-col gap-5 p-6">

                {/* ── Header con filtro de período ──────────────── */}
                <div className="flex items-center justify-between">
                    <div>
                        <h1 className="text-2xl font-bold text-gray-900">Dashboard</h1>
                        <p className="text-sm text-gray-500 capitalize mt-0.5">{currentMonth}</p>
                    </div>
                    <div className="flex items-center gap-1 bg-gray-100 rounded-lg p-1">
                        {PERIOD_OPTIONS.map((opt) => (
                            <button
                                key={opt.value}
                                onClick={() => handlePeriodChange(opt.value)}
                                className={`px-3 py-1.5 rounded-md text-sm font-medium transition-all ${selectedPeriod === opt.value
                                        ? 'bg-white text-gray-900 shadow-sm'
                                        : 'text-gray-500 hover:text-gray-700'
                                    }`}
                            >
                                {opt.label}
                            </button>
                        ))}
                    </div>
                </div>

                {/* ── KPIs — fila 1 ─────────────────────────────── */}
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                    <KpiCard
                        title="Total productos"
                        value={kpis.total_products}
                        icon={<Package className="h-5 w-5" />}
                        color="blue"
                    />
                    <KpiCard
                        title="Stock bajo"
                        value={kpis.low_stock_count}
                        subtitle={kpis.out_of_stock_count > 0 ? `${kpis.out_of_stock_count} sin stock` : undefined}
                        icon={<AlertTriangle className="h-5 w-5" />}
                        color={kpis.low_stock_count > 0 ? 'amber' : 'gray'}
                        alert={kpis.low_stock_count > 0}
                    />
                    <KpiCard
                        title="Lotes por vencer"
                        value={kpis.expiring_count}
                        subtitle="próximos 30 días"
                        icon={<CalendarX className="h-5 w-5" />}
                        color={kpis.expiring_count > 0 ? 'red' : 'gray'}
                        alert={kpis.expiring_count > 0}
                    />
                    <KpiCard
                        title="Ventas del período"
                        value={`S/ ${kpis.sales_in_period.toFixed(2)}`}
                        subtitle={`${kpis.departures_in_period} salidas · ${kpis.entries_in_period} ingresos`}
                        icon={<DollarSign className="h-5 w-5" />}
                        color="green"
                    />
                </div>

                {/* ── KPIs lotes — fila 2 ───────────────────────── */}
                <div className="grid grid-cols-4 gap-3">
                    {[
                        { label: 'Lotes activos', value: batchStats.active, color: 'bg-green-50 text-green-700 border-green-200' },
                        { label: 'Por vencer', value: batchStats.expiring, color: 'bg-amber-50 text-amber-700 border-amber-200' },
                        { label: 'Vencidos', value: batchStats.expired, color: 'bg-red-50 text-red-700 border-red-200' },
                        { label: 'Agotados', value: batchStats.depleted, color: 'bg-gray-50 text-gray-700 border-gray-200' },
                    ].map((stat) => (
                        <div
                            key={stat.label}
                            className={`flex items-center justify-between rounded-lg border px-4 py-3 ${stat.color}`}
                        >
                            <div className="flex items-center gap-2">
                                <Layers className="h-4 w-4 opacity-70" />
                                <span className="text-sm font-medium">{stat.label}</span>
                            </div>
                            <span className="text-xl font-bold">{stat.value}</span>
                        </div>
                    ))}
                </div>

                {/* ── Gráficos principales ──────────────────────── */}
                <div className="grid grid-cols-3 gap-4">
                    {/* Ingresos vs Salidas — ocupa 2 columnas */}
                    <div className="col-span-2">
                        <EntriesVsDeparturesChart data={charts.entries_vs_departures} />
                    </div>

                    {/* Ventas por día */}
                    <div className="col-span-1">
                        <SalesByWeekdayChart data={charts.sales_by_weekday} />
                    </div>
                </div>

                {/* ── Segunda fila de gráficos ──────────────────── */}
                <div className="grid grid-cols-2 gap-4">
                    <TopProductsChart data={charts.top_products} />
                    <CriticalStockChart data={charts.critical_stock} />
                </div>

                {/* ── Calendario + Alertas ──────────────────────── */}
                <div className="grid grid-cols-3 gap-4">
                    {/* Calendario ocupa 2 columnas */}
                    <div className="col-span-1">
                        <BatchesCalendar data={expiringCalendar} />
                    </div>

                    {/* Panel de alertas */}
                    <div className="col-span-2">
                        <AlertsPanel
                            lowStockProducts={lowStockProducts}
                            expiringBatches={expiringBatches}
                            recentMovements={recentMovements}
                        />
                    </div>
                </div>

            </div>
        </>
    )
}