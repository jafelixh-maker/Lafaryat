import { Head, router } from '@inertiajs/react'
import { Package, AlertTriangle, CalendarX, DollarSign, Layers, LayoutGrid } from 'lucide-react'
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
        router.get('/', { period: p }, { preserveState: true, replace: true, preserveScroll: true, })
    }

    const currentMonth = new Date().toLocaleDateString('es-PE', {
        month: 'long', year: 'numeric',
    })

    return (
        <>
            <Head title="Dashboard de Control" />

            <div className="flex flex-col gap-6 p-8 bg-slate-50/50 min-h-screen">

                {/* ── Header con Filtro Ejecutivo ──────────────── */}
                <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-6 pb-5 border-b border-slate-200/80 ">
                    <div className="flex items-center gap-4">
                        <span className="p-3 bg-gradient-to-br from-[#215de5]/10 to-indigo-600/10 text-[#215de5] rounded-2xl border border-blue-100 shadow-sm shrink-0 mt-0.5">
                            <LayoutGrid className="h-6 w-6 stroke-[2.5]" />
                        </span>
                        <div>
                            <h1 className="text-2xl font-bold tracking-tight text-slate-900">Dashboard de Gestión</h1>
                            <p className="text-sm text-slate-500 capitalize mt-0.5">{currentMonth}</p>
                        </div>
                    </div>
                </div>

                {/* ── Fila 1: KPIs Principales ─────────────────────────────── */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
                    <KpiCard
                        title="Total Productos"
                        value={kpis.total_products}
                        icon={<Package className="h-5 w-5" />}
                        color="blue"
                    />
                    <KpiCard
                        title="Stock Crítico / Bajo"
                        value={kpis.low_stock_count}
                        subtitle={kpis.out_of_stock_count > 0 ? `${kpis.out_of_stock_count} críticamente sin stock` : undefined}
                        icon={<AlertTriangle className="h-5 w-5" />}
                        color={kpis.low_stock_count > 0 ? 'amber' : 'gray'}
                        alert={kpis.low_stock_count > 0}
                    />
                    <KpiCard
                        title="Lotes por Vencer"
                        value={kpis.expiring_count}
                        subtitle="Próximos 30 días"
                        icon={<CalendarX className="h-5 w-5" />}
                        color={kpis.expiring_count > 0 ? 'red' : 'gray'}
                        alert={kpis.expiring_count > 0}
                    />
                    <KpiCard
                        title="Ventas del Período"
                        value={`S/ ${kpis.sales_in_period.toLocaleString('es-PE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`}
                        subtitle={`${kpis.departures_in_period} salidas · ${kpis.entries_in_period} ingresos`}
                        icon={<DollarSign className="h-5 w-5" />}
                        color="green"
                    />
                </div>

                {/* ── Fila 2: Sub-KPIs de Lotes Muted ───────────────────────── */}
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                    {[
                        { label: 'Lotes activos', value: batchStats.active, color: 'bg-emerald-50/60 text-emerald-700 border-emerald-100' },
                        { label: 'Por vencer', value: batchStats.expiring, color: 'bg-amber-50/60 text-amber-700 border-amber-100' },
                        { label: 'Vencidos', value: batchStats.expired, color: 'bg-rose-50/60 text-rose-700 border-rose-100' },
                        { label: 'Agotados', value: batchStats.depleted, color: 'bg-slate-100/60 text-slate-600 border-slate-200/60' },
                    ].map((stat) => (
                        <div
                            key={stat.label}
                            className={`flex items-center justify-between rounded-xl border p-4 transition-all hover:shadow-sm ${stat.color}`}
                        >
                            <div className="flex items-center gap-2.5 min-w-0">
                                <Layers className="h-4 w-4 opacity-75 shrink-0" />
                                <span className="text-xs font-medium tracking-wide truncate">{stat.label}</span>
                            </div>
                            <span className="text-lg font-bold ml-2">{stat.value}</span>
                        </div>
                    ))}
                </div>

                {/* ── Fila 3: Bloque Analítico Principal ──────────────────────── */}

                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
                    <div className="lg:col-span-1 h-full">
                        <BatchesCalendar data={expiringCalendar} />
                    </div>
                    <div className="lg:col-span-2 h-full">
                        <AlertsPanel
                            lowStockProducts={lowStockProducts}
                            expiringBatches={expiringBatches}
                            recentMovements={recentMovements}
                        />
                    </div>
                </div>

                <div className="flex items-center justify-start gap-4">
                    <div className="flex items-center gap-1 bg-slate-100/80 p-1 rounded-xl self-start sm:self-auto">
                        {PERIOD_OPTIONS.map((opt) => (
                            <button
                                key={opt.value}
                                onClick={() => handlePeriodChange(opt.value)}
                                className={`px-4 py-1.5 rounded-lg text-xs font-semibold tracking-wide transition-all duration-200 ${selectedPeriod === opt.value
                                    ? 'bg-white text-slate-900 shadow-sm'
                                    : 'text-slate-500 hover:text-slate-800'
                                    }`}
                            >
                                {opt.label}
                            </button>
                        ))}
                    </div>
                </div>

                {/* ── Fila 3: Bloque Analítico Principal ──────────────────────── */}
                <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
                    <div className="lg:col-span-2">
                        <EntriesVsDeparturesChart data={charts.entries_vs_departures} />
                    </div>
                    <div className="lg:col-span-2">
                        <SalesByWeekdayChart data={charts.sales_by_weekday} />
                    </div>
                </div>

                {/* ── Fila 4: Distribución y Quiebres de Inventario ──────────────────── */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    <TopProductsChart data={charts.top_products} />
                    <CriticalStockChart data={charts.critical_stock} />
                </div>

            </div>
        </>
    )
}