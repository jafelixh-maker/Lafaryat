import { Head, router } from '@inertiajs/react'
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

const money = (n: number) => n.toLocaleString('es-PE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })

export default function Dashboard({
    period, kpis, charts, batchStats,
    expiringCalendar, lowStockProducts, expiringBatches, recentMovements,
}: Props) {
    const [selectedPeriod, setSelectedPeriod] = useState(period)

    function handlePeriodChange(p: string) {
        setSelectedPeriod(p)
        router.get('/', { period: p }, { preserveState: true, replace: true, preserveScroll: true })
    }

    const today = new Date().toLocaleDateString('es-PE', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })

    const batchChips = [
        { label: 'Lotes activos', value: batchStats.active, dot: 'bg-[#5aa62b]' },
        { label: 'Por vencer', value: batchStats.expiring, dot: 'bg-amber-500' },
        { label: 'Vencidos', value: batchStats.expired, dot: 'bg-rose-500' },
        { label: 'Agotados', value: batchStats.depleted, dot: 'bg-slate-400' },
    ]

    return (
        <>
            <Head title="Inicio" />

            <div className="lafaryat-page">
                {/* Encabezado con el selector de período */}
                <div className="lafaryat-page-header">
                    <div>
                        <h1>Resumen del almacén</h1>
                        <p className="capitalize">{today}</p>
                    </div>
                    <div className="flex items-center gap-0.5 rounded-lg border border-[#004f7d]/15 bg-white p-0.5">
                        {PERIOD_OPTIONS.map((opt) => (
                            <button
                                key={opt.value}
                                onClick={() => handlePeriodChange(opt.value)}
                                className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors ${selectedPeriod === opt.value
                                    ? 'bg-[#004f7d] text-white'
                                    : 'text-slate-600 hover:bg-[#004f7d]/8'
                                    }`}
                            >
                                {opt.label}
                            </button>
                        ))}
                    </div>
                </div>

                {/* Indicadores principales */}
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
                    <KpiCard
                        solid
                        tone="navy"
                        title="Ventas del período"
                        value={`S/ ${money(kpis.sales_in_period)}`}
                        subtitle={`${kpis.departures_in_period} salidas · ${kpis.entries_in_period} ingresos`}
                    />
                    <KpiCard tone="navy" title="Productos en catálogo" value={kpis.total_products} />
                    <KpiCard
                        tone={kpis.low_stock_count > 0 || kpis.out_of_stock_count > 0 ? 'amber' : 'green'}
                        title="Sin stock / stock bajo"
                        value={kpis.out_of_stock_count + kpis.low_stock_count}
                        subtitle={`${kpis.out_of_stock_count} sin stock · ${kpis.low_stock_count} bajo mínimo`}
                    />
                    <KpiCard
                        tone={kpis.expiring_count > 0 ? 'red' : 'green'}
                        title="Lotes por vencer"
                        value={kpis.expiring_count}
                        subtitle="Próximos 30 días"
                    />
                </div>

                {/* Estado de los lotes en una sola franja */}
                <div className="flex flex-wrap items-center gap-x-6 gap-y-2 rounded-lg border border-[#004f7d]/10 bg-white px-4 py-2.5">
                    <span className="text-xs font-semibold text-[#003a5c]">Lotes</span>
                    {batchChips.map((chip) => (
                        <span key={chip.label} className="flex items-center gap-2 text-sm text-slate-600">
                            <span className={`size-2 rounded-full ${chip.dot}`} />
                            {chip.label}
                            <strong className="text-base text-slate-900">{chip.value}</strong>
                        </span>
                    ))}
                </div>

                {/* Vencimientos y actividad */}
                <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-3">
                    <BatchesCalendar data={expiringCalendar} />
                    <div className="lg:col-span-2">
                        <AlertsPanel
                            lowStockProducts={lowStockProducts}
                            expiringBatches={expiringBatches}
                            recentMovements={recentMovements}
                        />
                    </div>
                </div>

                {/* Gráficos del período */}
                <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                    <EntriesVsDeparturesChart data={charts.entries_vs_departures} />
                    <SalesByWeekdayChart data={charts.sales_by_weekday} />
                </div>

                <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                    <TopProductsChart data={charts.top_products} />
                    <CriticalStockChart data={charts.critical_stock} />
                </div>
            </div>
        </>
    )
}
