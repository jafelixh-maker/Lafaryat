import { Package } from 'lucide-react'
import { useState } from 'react'
import { Badge } from '@/components/ui/badge'
import { Label } from '@/components/ui/label'
import {
    Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@/components/ui/select'
import {
    Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from '@/components/ui/table'
import type { SelectOption } from '@/types'
import { ReportWrapper } from './ReportWrapper'

interface Props {
    categories: SelectOption[]
    laboratories: SelectOption[]
}

interface StockRow {
    name: string; category: string; laboratory: string
    sku: string; current_stock: number; min_stock: number
    sale_price: string; status: string
}

const STATUS_CLASS: Record<string, string> = {
    'Normal': 'bg-emerald-50 text-emerald-700 border-emerald-200/60 font-medium',
    'Stock bajo': 'bg-amber-50 text-amber-700 border-amber-200/60 font-medium',
    'Sin stock': 'bg-rose-50 text-rose-700 border-rose-200/60 font-medium',
}

export function StockReport({ categories, laboratories }: Props) {
    const [filters, setFilters] = useState({ category_id: '', laboratory_id: '', status: '' })
    const [data, setData] = useState<StockRow[]>([])
    const [summary, setSummary] = useState<any>(null)
    const [loading, setLoading] = useState(false)

    function buildQuery() {
        const p = new URLSearchParams()

        if (filters.category_id) {
            p.set('category_id', filters.category_id)
        }

        if (filters.laboratory_id) {
            p.set('laboratory_id', filters.laboratory_id)
        }

        if (filters.status) {
            p.set('status', filters.status)
        }

        return p.toString()
    }

    async function handlePreview() {
        setLoading(true)

        try {
            const res = await fetch(`/reports/preview/stock?${buildQuery()}`)
            const json = await res.json()
            setData(json.data)
            setSummary(json.summary)
        } finally {
            setLoading(false)
        }
    }

    const filterEl = (
        <div className="space-y-5">
            {/* Formulario de Filtros */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="space-y-1.5">
                    <Label className="text-xs font-semibold text-slate-700">Categoría</Label>
                    <Select value={filters.category_id || 'all'} onValueChange={(v) => setFilters({ ...filters, category_id: v === 'all' ? '' : v })}>
                        <SelectTrigger className="w-full h-9 text-xs border-slate-200 bg-white shadow-xs focus:ring-[#004f7d]/20 focus:border-[#004f7d]"><SelectValue placeholder="Todas" /></SelectTrigger>
                        <SelectContent>
                            <SelectItem value="all">Todas las categorías</SelectItem>
                            {categories.map((c) => <SelectItem key={c.id} value={c.id.toString()}>{c.name}</SelectItem>)}
                        </SelectContent>
                    </Select>
                </div>
                <div className="space-y-1.5">
                    <Label className="text-xs font-semibold text-slate-700">Laboratorio</Label>
                    <Select value={filters.laboratory_id || 'all'} onValueChange={(v) => setFilters({ ...filters, laboratory_id: v === 'all' ? '' : v })}>
                        <SelectTrigger className="w-full h-9 text-xs border-slate-200 bg-white shadow-xs focus:ring-[#004f7d]/20 focus:border-[#004f7d]"><SelectValue placeholder="Todos" /></SelectTrigger>
                        <SelectContent>
                            <SelectItem value="all">Todos los laboratorios</SelectItem>
                            {laboratories.map((l) => <SelectItem key={l.id} value={l.id.toString()}>{l.name}</SelectItem>)}
                        </SelectContent>
                    </Select>
                </div>
                <div className="space-y-1.5">
                    <Label className="text-xs font-semibold text-slate-700">Estado de Inventario</Label>
                    <Select value={filters.status || 'all'} onValueChange={(v) => setFilters({ ...filters, status: v === 'all' ? '' : v })}>
                        <SelectTrigger className="w-full h-9 text-xs border-slate-200 bg-white shadow-xs focus:ring-[#004f7d]/20 focus:border-[#004f7d]"><SelectValue placeholder="Todos" /></SelectTrigger>
                        <SelectContent>
                            <SelectItem value="all">Todos los estados</SelectItem>
                            <SelectItem value="normal">Normal</SelectItem>
                            <SelectItem value="low_stock">Stock bajo</SelectItem>
                            <SelectItem value="out_of_stock">Sin stock</SelectItem>
                        </SelectContent>
                    </Select>
                </div>
            </div>

            {/* Tarjetas KPI de Resumen */}
            {summary && (
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4 pt-1 animate-in fade-in duration-200">
                    {[
                        { label: 'Total ítems', value: summary.total, color: 'border-l-slate-400 bg-slate-50' },
                        { label: 'Stock Normal', value: summary.normal, color: 'border-l-emerald-500 bg-emerald-50/40 text-emerald-900' },
                        { label: 'Stock Bajo', value: summary.low_stock, color: 'border-l-amber-500 bg-amber-50/40 text-amber-900' },
                        { label: 'Agotados', value: summary.out, color: 'border-l-rose-500 bg-rose-50/40 text-rose-900' },
                    ].map((s) => (
                        <div key={s.label} className={`rounded-xl border border-slate-200/60 border-l-4 p-3.5 shadow-xs transition-all ${s.color}`}>
                            <p className="text-[10px] uppercase tracking-wider font-semibold text-slate-500">{s.label}</p>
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
                <TableRow className="bg-slate-50 hover:bg-slate-50 border-b border-slate-200 text-slate-700">
                    <TableHead className="font-semibold text-xs py-3">Producto</TableHead>
                    <TableHead className="font-semibold text-xs py-3">Categoría</TableHead>
                    <TableHead className="font-semibold text-xs py-3">Laboratorio</TableHead>
                    <TableHead className="font-semibold text-xs py-3">SKU / Cód</TableHead>
                    <TableHead className="font-semibold text-xs py-3 text-center">Stock actual</TableHead>
                    <TableHead className="font-semibold text-xs py-3 text-center">Stock Mín.</TableHead>
                    <TableHead className="font-semibold text-xs py-3 text-right">Precio Venta</TableHead>
                    <TableHead className="font-semibold text-xs py-3">Estado</TableHead>
                </TableRow>
            </TableHeader>
            <TableBody>
                {data.map((row, i) => (
                    <TableRow key={i} className="text-slate-700 hover:bg-slate-50/80 transition-colors border-b border-slate-100">
                        <TableCell className="font-medium text-slate-900 py-3">{row.name}</TableCell>
                        <TableCell className="text-slate-500 py-3">{row.category}</TableCell>
                        <TableCell className="text-slate-500 py-3">{row.laboratory}</TableCell>
                        <TableCell className="font-mono text-xs text-slate-400 py-3">{row.sku}</TableCell>
                        <TableCell className="text-center font-bold text-slate-900 py-3">{row.current_stock}</TableCell>
                        <TableCell className="text-center text-slate-400 py-3">{row.min_stock}</TableCell>
                        <TableCell className="text-right font-medium text-slate-900 py-3">S/ {parseFloat(row.sale_price).toFixed(2)}</TableCell>
                        <TableCell className="py-3">
                            <Badge variant="outline" className={`text-[10px] px-2 py-0.5 rounded-md ${STATUS_CLASS[row.status] ?? ''}`}>
                                {row.status}
                            </Badge>
                        </TableCell>
                    </TableRow>
                ))}
            </TableBody>
        </Table>
    )

    return (
        <ReportWrapper
            title="Inventario de Stock Actual"
            description="Estado físico, cuantificación de existencias y alertas de reposición"
            icon={<Package className="h-5 w-5 text-[#004f7d]" />}
            filters={filterEl}
            preview={previewEl}
            previewUrl={`/reports/preview/stock?${buildQuery()}`}
            pdfUrl={`/reports/stock/pdf?${buildQuery()}`}
            excelUrl={`/reports/stock/excel?${buildQuery()}`}
            hasData={data.length > 0}
            total={data.length}
            onPreview={handlePreview}
            loading={loading}
        />
    )
}
