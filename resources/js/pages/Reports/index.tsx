"use client"

import { Head } from '@inertiajs/react'
import {
    FileSpreadsheet, FileText, Package,
    ClipboardList, CalendarX, TrendingUp,
    RotateCcw, FlaskConical, Info, BarChart3
} from 'lucide-react'
import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
    Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@/components/ui/select'
import type { SelectOption, PageProps } from '@/types'

interface Props extends PageProps {
    products: SelectOption[]
    categories: SelectOption[]
    laboratories: SelectOption[]
}

const MOVEMENT_TYPES = [
    { value: 'entry', label: 'Ingreso' },
    { value: 'exit', label: 'Venta' },
    { value: 'transfer', label: 'Transferencia' },
    { value: 'loss', label: 'Merma' },
    { value: 'expired', label: 'Baja por vencimiento' },
    { value: 'adjustment', label: 'Ajuste' },
]

const STOCK_STATUSES = [
    { value: 'normal', label: 'Normal' },
    { value: 'low', label: 'Stock bajo' },
    { value: 'out', label: 'Sin stock' },
]

const DAY_OPTIONS = [
    { value: '30', label: '30 días' },
    { value: '60', label: '60 días' },
    { value: '90', label: '90 días' },
    { value: '180', label: '6 meses' },
    { value: '365', label: '1 año' },
]

function buildQuery(params: Record<string, string | number | undefined>): string {
    const parts = Object.entries(params)
        .filter(([, v]) => {
            return v !== '' && v !== undefined && v !== 'all'
        })
        .map(([k, v]) => {
            return `${k}=${encodeURIComponent(String(v))}`
        })

    return parts.length ? '?' + parts.join('&') : ''
}

function download(url: string) {
    window.location.href = url
}

function ReportSectionHeader({
    title,
    description,
    icon
}: {
    title: string;
    description: string;
    icon: React.ReactNode
}) {
    return (
        <div className="flex items-start gap-3.5 pb-4 border-b border-slate-100">
            <div className="p-2 rounded-xl bg-slate-50 border border-slate-100 text-[#215de5] shrink-0">
                {icon}
            </div>
            <div className="space-y-0.5">
                <h3 className="text-sm font-black text-slate-900 tracking-tight">{title}</h3>
                <p className="text-xs font-medium text-slate-400 leading-relaxed">{description}</p>
            </div>
        </div>
    )
}

function ExportActions({ pdfUrl, excelUrl, infoText }: { pdfUrl: string; excelUrl: string; infoText: string }) {
    return (
        <div className="space-y-4 pt-2">
            {/* Bloque informativo contextual para el usuario */}
            <div className="flex gap-2 p-3 bg-slate-50 border border-slate-100 rounded-xl items-start">
                <Info className="h-3.5 w-3.5 text-[#215de5] shrink-0 mt-0.5" />
                <p className="text-[11px] font-semibold text-slate-500 leading-normal">{infoText}</p>
            </div>
            {/* Botones de acción */}
            <div className="flex items-center gap-2">
                <Button
                    variant="outline"
                    className="flex-1 gap-2 text-xs font-bold border-slate-200 hover:bg-slate-50 rounded-xl h-10 shadow-sm transition-all active:scale-[0.98]"
                    onClick={() => {
                        download(pdfUrl)
                    }}
                >
                    <FileText className="h-4 w-4 text-rose-600 shrink-0" />
                    <span>PDF</span>
                </Button>
                <Button
                    variant="outline"
                    className="flex-1 gap-2 text-xs font-bold border-slate-200 hover:bg-slate-50 rounded-xl h-10 shadow-sm transition-all active:scale-[0.98]"
                    onClick={() => {
                        download(excelUrl)
                    }}
                >
                    <FileSpreadsheet className="h-4 w-4 text-emerald-600 shrink-0" />
                    <span>Excel</span>
                </Button>
            </div>
        </div>
    )
}

function SelectFilter({
    label, value, onChange, placeholder, options,
}: {
    label: string
    value: string
    onChange: (v: string) => void
    placeholder: string
    options: { value: string; label: string }[]
}) {
    return (
        <div className="space-y-1.5">
            <Label className="text-[10px] font-black text-slate-400 uppercase tracking-wider">{label}</Label>
            <Select
                value={value || 'all'}
                onValueChange={(v) => {
                    onChange(v === 'all' ? '' : v)
                }}
            >
                <SelectTrigger className="h-10 text-xs font-semibold border-slate-200 rounded-xl bg-slate-50/40 focus:ring-1 focus:ring-[#215de5]">
                    <SelectValue placeholder={placeholder} />
                </SelectTrigger>
                <SelectContent className="rounded-xl">
                    <SelectItem value="all" className="text-xs font-semibold text-slate-400">{placeholder}</SelectItem>
                    {options.map((o) => {
                        return (
                            <SelectItem key={o.value} value={o.value} className="text-xs font-medium">
                                {o.label}
                            </SelectItem>
                        )
                    })}
                </SelectContent>
            </Select>
        </div>
    )
}

export default function ReportsIndex({ products, categories, laboratories }: Props) {
    const [stockFilters, setStockFilters] = useState({ category_id: '', laboratory_id: '', stock_status: '' })
    const [kardexFilters, setKardexFilters] = useState({ product_id: '', type: '', date_from: '', date_to: '' })
    const [expiringDays, setExpiringDays] = useState('90')
    const [salesFilters, setSalesFilters] = useState({ product_id: '', category_id: '', date_from: '', date_to: '' })
    const [noMovFilters, setNoMovFilters] = useState({ days: '90', category_id: '', laboratory_id: '' })
    const [labFilters, setLabFilters] = useState({ laboratory_id: '', date_from: '', date_to: '' })

    const productOptions = products.map((p) => {
        return { value: p.id.toString(), label: p.name }
    })
    const categoryOptions = categories.map((c) => {
        return { value: c.id.toString(), label: c.name }
    })
    const laboratoryOptions = laboratories.map((l) => {
        return { value: l.id.toString(), label: l.name }
    })

    return (
        <>
            <Head title="Consola de Reportes" />

            <div className="flex flex-col gap-6 p-8 bg-slate-50/50 min-h-screen">
                {/* Cabecera Principal */}
                <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-6 pb-5 border-b border-slate-200/80 ">
                    <div className="flex items-center gap-4">
                        <span className="p-3 bg-gradient-to-br from-[#215de5]/10 to-indigo-600/10 text-[#215de5] rounded-2xl border border-blue-100 shadow-sm shrink-0 mt-0.5">
                            <BarChart3 className="h-6 w-6 stroke-[2.5]" />
                        </span>
                        <div>
                            <h1 className="text-2xl font-bold tracking-tight text-slate-950">Centro de Reportes y Auditoría</h1>
                            <p className="text-xs font-semibold text-slate-400 mt-0.5">
                                Filtre parámetros específicos del almacén y descargue auditorías ejecutivas consolidadas.
                            </p>
                        </div>
                    </div>
                </div>

                {/* Grid Autoadaptativo de Alta Fidelidad */}
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">

                    {/* Tarjeta 1: Stock Actual */}
                    <Card className="border-slate-100 shadow-sm bg-white rounded-2xl flex flex-col justify-between p-5 space-y-5">
                        <ReportSectionHeader
                            title="Stock Actual de Inventario"
                            description="Catálogo general de existencias operacionales y valorizaciones fijas."
                            icon={<Package className="h-4 w-4" />}
                        />
                        <div className="space-y-3">
                            <SelectFilter
                                label="Categoría"
                                value={stockFilters.category_id}
                                onChange={(v) => {
                                    setStockFilters({ ...stockFilters, category_id: v })
                                }}
                                placeholder="Todas las categorías"
                                options={categoryOptions}
                            />
                            <SelectFilter
                                label="Laboratorio"
                                value={stockFilters.laboratory_id}
                                onChange={(v) => {
                                    setStockFilters({ ...stockFilters, laboratory_id: v })
                                }}
                                placeholder="Todos los laboratorios"
                                options={laboratoryOptions}
                            />
                            <SelectFilter
                                label="Estado del Stock"
                                value={stockFilters.stock_status}
                                onChange={(v) => {
                                    setStockFilters({ ...stockFilters, stock_status: v })
                                }}
                                placeholder="Todos los estados"
                                options={STOCK_STATUSES}
                            />
                        </div>
                        <ExportActions
                            pdfUrl={'/reports/stock/pdf' + buildQuery(stockFilters)}
                            excelUrl={'/reports/stock/excel' + buildQuery(stockFilters)}
                            infoText="Genera un balance del inventario con precios de costo, venta y cálculo automático de mermas financieras asociadas."
                        />
                    </Card>

                    {/* Tarjeta 2: Kardex Operativo */}
                    <Card className="border-slate-100 shadow-sm bg-white rounded-2xl flex flex-col justify-between p-5 space-y-5">
                        <ReportSectionHeader
                            title="Historial de Kardex"
                            description="Trazabilidad detallada de transacciones, ingresos, salidas y ajustes."
                            icon={<ClipboardList className="h-4 w-4" />}
                        />
                        <div className="space-y-3">
                            <SelectFilter
                                label="Producto Específico"
                                value={kardexFilters.product_id}
                                onChange={(v) => {
                                    setKardexFilters({ ...kardexFilters, product_id: v })
                                }}
                                placeholder="Todos los productos"
                                options={productOptions}
                            />
                            <SelectFilter
                                label="Tipo de Movimiento"
                                value={kardexFilters.type}
                                onChange={(v) => {
                                    setKardexFilters({ ...kardexFilters, type: v })
                                }}
                                placeholder="Todos los movimientos"
                                options={MOVEMENT_TYPES}
                            />
                            <div className="grid grid-cols-2 gap-2">
                                <div className="space-y-1">
                                    <Label className="text-[10px] font-black text-slate-400 uppercase tracking-wider">Desde</Label>
                                    <Input type="date" value={kardexFilters.date_from} className="h-10 text-xs font-semibold border-slate-200 rounded-xl bg-slate-50/40" onChange={(e) => {
                                        setKardexFilters({ ...kardexFilters, date_from: e.target.value })
                                    }} />
                                </div>
                                <div className="space-y-1">
                                    <Label className="text-[10px] font-black text-slate-400 uppercase tracking-wider">Hasta</Label>
                                    <Input type="date" value={kardexFilters.date_to} className="h-10 text-xs font-semibold border-slate-200 rounded-xl bg-slate-50/40" onChange={(e) => {
                                        setKardexFilters({ ...kardexFilters, date_to: e.target.value })
                                    }} />
                                </div>
                            </div>
                        </div>
                        <ExportActions
                            pdfUrl={'/reports/kardex/pdf' + buildQuery(kardexFilters)}
                            excelUrl={'/reports/kardex/excel' + buildQuery(kardexFilters)}
                            infoText="Muestra la auditoría forense de entradas y salidas ordenadas cronológicamente con referencias de usuario."
                        />
                    </Card>

                    {/* Tarjeta 3: Lotes por Vencer */}
                    <Card className="border-slate-100 shadow-sm bg-white rounded-2xl flex flex-col justify-between p-5 space-y-5">
                        <ReportSectionHeader
                            title="Lotes Próximos a Vencer"
                            description="Análisis preventivo de fechas de caducidad para mitigar pérdidas."
                            icon={<CalendarX className="h-4 w-4" />}
                        />
                        <div className="space-y-3">
                            <Label className="text-[10px] font-black text-slate-400 uppercase tracking-wider">Período Límite de Expiración</Label>
                            <Select value={expiringDays} onValueChange={setExpiringDays}>
                                <SelectTrigger className="h-10 text-xs font-semibold border-slate-200 rounded-xl bg-slate-50/40">
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent className="rounded-xl">
                                    {DAY_OPTIONS.map((d) => {
                                        return (
                                            <SelectItem key={d.value} value={d.value} className="text-xs font-medium">
                                                Vence dentro de {d.label}
                                            </SelectItem>
                                        )
                                    })}
                                </SelectContent>
                            </Select>
                        </div>
                        <ExportActions
                            pdfUrl={`/reports/expiring/pdf?days=${expiringDays}`}
                            excelUrl={`/reports/expiring/excel?days=${expiringDays}`}
                            infoText="El reporte resalta en color carmín los lotes que requieren acciones de venta inmediata o retiro del sistema."
                        />
                    </Card>

                    {/* Tarjeta 4: Ventas por Período */}
                    <Card className="border-slate-100 shadow-sm bg-white rounded-2xl flex flex-col justify-between p-5 space-y-5">
                        <ReportSectionHeader
                            title="Volumen de Ventas y Salidas"
                            description="Consolidado financiero del movimiento comercial de la plataforma."
                            icon={<TrendingUp className="h-4 w-4" />}
                        />
                        <div className="space-y-3">
                            <SelectFilter
                                label="Producto"
                                value={salesFilters.product_id}
                                onChange={(v) => {
                                    setSalesFilters({ ...salesFilters, product_id: v })
                                }}
                                placeholder="Todos los productos"
                                options={productOptions}
                            />
                            <SelectFilter
                                label="Categoría"
                                value={salesFilters.category_id}
                                onChange={(v) => {
                                    setSalesFilters({ ...salesFilters, category_id: v })
                                }}
                                placeholder="Todas las categorías"
                                options={categoryOptions}
                            />
                            <div className="grid grid-cols-2 gap-2">
                                <div className="space-y-1">
                                    <Label className="text-[10px] font-black text-slate-400 uppercase tracking-wider">Desde</Label>
                                    <Input type="date" value={salesFilters.date_from} className="h-10 text-xs font-semibold border-slate-200 rounded-xl bg-slate-50/40" onChange={(e) => {
                                        setSalesFilters({ ...salesFilters, date_from: e.target.value })
                                    }} />
                                </div>
                                <div className="space-y-1">
                                    <Label className="text-[10px] font-black text-slate-400 uppercase tracking-wider">Hasta</Label>
                                    <Input type="date" value={salesFilters.date_to} className="h-10 text-xs font-semibold border-slate-200 rounded-xl bg-slate-50/40" onChange={(e) => {
                                        setSalesFilters({ ...salesFilters, date_to: e.target.value })
                                    }} />
                                </div>
                            </div>
                        </div>
                        <ExportActions
                            pdfUrl={'/reports/sales/pdf' + buildQuery(salesFilters)}
                            excelUrl={'/reports/sales/excel' + buildQuery(salesFilters)}
                            infoText="El archivo Excel incluye hojas de cálculo dinámicas automatizadas con gráficos de resumen por producto."
                        />
                    </Card>

                    {/* Tarjeta 5: Productos sin Rotación */}
                    <Card className="border-slate-100 shadow-sm bg-white rounded-2xl flex flex-col justify-between p-5 space-y-5">
                        <ReportSectionHeader
                            title="Inventario Estancado"
                            description="Identificación de artículos inmóviles sin transacciones registradas."
                            icon={<RotateCcw className="h-4 w-4" />}
                        />
                        <div className="space-y-3">
                            <div className="space-y-1.5">
                                <Label className="text-[10px] font-black text-slate-400 uppercase tracking-wider">Tiempo de Inactividad</Label>
                                <Select
                                    value={noMovFilters.days}
                                    onValueChange={(v) => {
                                        setNoMovFilters({ ...noMovFilters, days: v })
                                    }}
                                >
                                    <SelectTrigger className="h-10 text-xs font-semibold border-slate-200 rounded-xl bg-slate-50/40">
                                        <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent className="rounded-xl">
                                        {DAY_OPTIONS.map((d) => {
                                            return (
                                                <SelectItem key={d.value} value={d.value} className="text-xs font-medium">
                                                    Sin movimientos por {d.label}
                                                </SelectItem>
                                            )
                                        })}
                                    </SelectContent>
                                </Select>
                            </div>
                            <SelectFilter
                                label="Categoría"
                                value={noMovFilters.category_id}
                                onChange={(v) => {
                                    setNoMovFilters({ ...noMovFilters, category_id: v })
                                }}
                                placeholder="Todas las categorías"
                                options={categoryOptions}
                            />
                            <SelectFilter
                                label="Laboratorio / Proveedor"
                                value={noMovFilters.laboratory_id}
                                onChange={(v) => {
                                    setNoMovFilters({ ...noMovFilters, laboratory_id: v })
                                }}
                                placeholder="Todos los laboratorios"
                                options={laboratoryOptions}
                            />
                        </div>
                        <ExportActions
                            pdfUrl={'/reports/no-movement/pdf' + buildQuery(noMovFilters)}
                            excelUrl={'/reports/no-movement/excel' + buildQuery(noMovFilters)}
                            infoText="Crucial para auditorías internas de compras. Ayuda a planificar liquidaciones de stock o devoluciones."
                        />
                    </Card>

                    {/* Tarjeta 6: Por Laboratorio */}
                    <Card className="border-slate-100 shadow-sm bg-white rounded-2xl flex flex-col justify-between p-5 space-y-5">
                        <ReportSectionHeader
                            title="Balances por Proveedor"
                            description="Agrupación comercial y de existencias acotadas a una sola firma."
                            icon={<FlaskConical className="h-4 w-4" />}
                        />
                        <div className="space-y-3">
                            <SelectFilter
                                label="Laboratorio Objetivo"
                                value={labFilters.laboratory_id}
                                onChange={(v) => {
                                    setLabFilters({ ...labFilters, laboratory_id: v })
                                }}
                                placeholder="Seleccionar un laboratorio"
                                options={laboratoryOptions}
                            />
                            <div className="grid grid-cols-2 gap-2">
                                <div className="space-y-1">
                                    <Label className="text-[10px] font-black text-slate-400 uppercase tracking-wider">Desde</Label>
                                    <Input type="date" value={labFilters.date_from} className="h-10 text-xs font-semibold border-slate-200 rounded-xl bg-slate-50/40" onChange={(e) => {
                                        setLabFilters({ ...labFilters, date_from: e.target.value })
                                    }} />
                                </div>
                                <div className="space-y-1">
                                    <Label className="text-[10px] font-black text-slate-400 uppercase tracking-wider">Hasta</Label>
                                    <Input type="date" value={labFilters.date_to} className="h-10 text-xs font-semibold border-slate-200 rounded-xl bg-slate-50/40" onChange={(e) => {
                                        setLabFilters({ ...labFilters, date_to: e.target.value })
                                    }} />
                                </div>
                            </div>
                        </div>
                        <ExportActions
                            pdfUrl={'/reports/laboratory/pdf' + buildQuery(labFilters)}
                            excelUrl={'/reports/laboratory/excel' + buildQuery(labFilters)}
                            infoText="Consolida cuentas por laboratorio, calculando la rotación neta de existencias de sus patentes registradas."
                        />
                    </Card>

                </div>
            </div>
        </>
    )
}