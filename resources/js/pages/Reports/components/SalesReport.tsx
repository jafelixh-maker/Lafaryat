import { TrendingUp } from 'lucide-react'
import { useState } from 'react'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
    Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from '@/components/ui/table'
import { ReportWrapper } from './ReportWrapper'

interface SaleRow {
    number: string; date: string; type: string
    customer: string; document: string
    items: number; total: number; user: string
}

interface Summary {
    total_sales: number; total_departures: number
    total_entries: number; total_purchased: number
}

const TYPE_LABELS: Record<string, string> = {
    sale: 'Salida', transfer: 'Transferencia', loss: 'Merma', expired: 'Baja',
}

export function SalesReport() {
    const today = new Date().toISOString().split('T')[0]
    const firstDay = new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString().split('T')[0]

    const [filters, setFilters] = useState({ date_from: firstDay, date_to: today })
    const [data, setData] = useState<SaleRow[]>([])
    const [summary, setSummary] = useState<Summary | null>(null)
    const [loading, setLoading] = useState(false)

    function buildQuery() {
        const p = new URLSearchParams()

        if (filters.date_from) {
            p.set('date_from', filters.date_from)
        }

        if (filters.date_to) {
            p.set('date_to', filters.date_to)
        }

        return p.toString()
    }

    async function handlePreview() {
        setLoading(true)

        try {
            const res = await fetch(`/reports/preview/sales?${buildQuery()}`)
            const json = await res.json()
            setData(json.departures ?? [])
            setSummary(json.summary)
        } finally {
            setLoading(false)
        }
    }

    const filterEl = (
        <div className="space-y-5">
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
                <div className="space-y-1.5">
                    <Label className="text-xs font-semibold text-slate-700">Rango de Apertura</Label>
                    <Input type="date" value={filters.date_from} onChange={(e) => setFilters({ ...filters, date_from: e.target.value })} className="h-9 w-full! text-xs border-slate-200 bg-white shadow-xs focus:ring-[#004f7d]/20 focus:border-[#004f7d]" />
                </div>
                <div className="space-y-1.5">
                    <Label className="text-xs font-semibold text-slate-700">Rango de Cierre</Label>
                    <Input type="date" value={filters.date_to} onChange={(e) => setFilters({ ...filters, date_to: e.target.value })} className="h-9 w-full! text-xs border-slate-200 bg-white shadow-xs focus:ring-[#004f7d]/20 focus:border-[#004f7d]" />
                </div>
            </div>

            {summary && (
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4 pt-1 animate-in fade-in duration-300">
                    {[
                        { label: 'Ingresos Facturados (Ventas)', value: `S/ ${summary.total_sales.toFixed(2)}`, color: 'border-l-[#004f7d] bg-sky-50/20 text-slate-900' },
                        { label: 'Unidades Despachadas', value: summary.total_departures, color: 'border-l-slate-400 bg-slate-50 text-slate-900' },
                        { label: 'Carga de Inventario (Entradas)', value: summary.total_entries, color: 'border-l-emerald-500 bg-emerald-50/20 text-emerald-950' },
                        { label: 'Inversión en Adquisiciones', value: `S/ ${summary.total_purchased.toFixed(2)}`, color: 'border-l-amber-500 bg-amber-50/20 text-amber-950' },
                    ].map((s) => (
                        <div key={s.label} className={`rounded-xl border border-slate-200/70 border-l-4 p-4 shadow-xs ${s.color}`}>
                            <p className="text-[10px] uppercase tracking-wider font-semibold opacity-75">{s.label}</p>
                            <p className="text-xl font-bold mt-1 tracking-tight">{s.value}</p>
                        </div>
                    ))}
                </div>
            )}
        </div>
    )

    const previewEl = (
        <Table>
            <TableHeader>
                <TableRow className="bg-slate-50/70 hover:bg-slate-50/70 border-b border-slate-200">
                    <TableHead className="font-semibold text-xs py-3 text-slate-700">N° Transación</TableHead>
                    <TableHead className="font-semibold text-xs py-3 text-slate-700">Fecha Emisión</TableHead>
                    <TableHead className="font-semibold text-xs py-3 text-slate-700">Flujo</TableHead>
                    <TableHead className="font-semibold text-xs py-3 text-slate-700">Cliente / Destinatario</TableHead>
                    <TableHead className="font-semibold text-xs py-3 text-slate-700">RUC / DNI</TableHead>
                    <TableHead className="font-semibold text-xs py-3 text-center text-slate-700">Items</TableHead>
                    <TableHead className="font-semibold text-xs py-3 text-right text-slate-700">Total Neto</TableHead>
                    <TableHead className="font-semibold text-xs py-3 text-slate-700">Efectuado Por</TableHead>
                </TableRow>
            </TableHeader>
            <TableBody>
                {data.map((row, i) => (
                    <TableRow key={i} className="hover:bg-slate-50/60 transition-colors border-b border-slate-100 text-xs">
                        <TableCell className="font-mono text-slate-900 font-semibold py-3">{row.number}</TableCell>
                        <TableCell className="text-slate-500 py-3">{row.date}</TableCell>
                        <TableCell className="py-3">
                            <Badge variant="outline" className="text-[10px] font-medium border-slate-200 rounded-md px-1.5 py-0">
                                {TYPE_LABELS[row.type] ?? row.type}
                            </Badge>
                        </TableCell>
                        <TableCell className="text-slate-800 font-medium py-3">{row.customer}</TableCell>
                        <TableCell className="font-mono text-slate-400 text-[11px] py-3">{row.document || '-'}</TableCell>
                        <TableCell className="text-center text-slate-600 py-3">{row.items}</TableCell>
                        <TableCell className="text-right font-bold text-slate-950 py-3">S/ {row.total.toFixed(2)}</TableCell>
                        <TableCell className="text-slate-500 py-3">{row.user}</TableCell>
                    </TableRow>
                ))}
            </TableBody>
        </Table>
    )

    return (
        <ReportWrapper
            title="Libro General de Ventas y Salidas"
            description="Conciliación de ingresos, valorización de operaciones corrientes y salidas de caja del almacén"
            icon={<TrendingUp className="h-5 w-5" />}
            filters={filterEl}
            preview={previewEl}
            previewUrl={`/reports/preview/sales?${buildQuery()}`}
            pdfUrl={`/reports/sales/pdf?${buildQuery()}`}
            excelUrl={`/reports/sales/excel?${buildQuery()}`}
            hasData={data.length > 0}
            total={data.length}
            onPreview={handlePreview}
            loading={loading}
        />
    )
}
