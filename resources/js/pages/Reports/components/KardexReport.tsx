import { ClipboardList } from 'lucide-react'
import { useState } from 'react'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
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
    products: SelectOption[]
}

interface KardexRow {
    date: string; type: string; product: string; batch: string
    reference: string; quantity: number; stock_before: number
    stock_after: number; user: string
}

const TYPE_CONFIG: Record<string, { label: string; color: string }> = {
    entry: { label: 'Ingreso', color: 'bg-emerald-50 text-emerald-700 border-emerald-200/50' },
    exit: { label: 'Salida', color: 'bg-blue-50 text-blue-700 border-blue-200/50' },
    transfer: { label: 'Transferencia', color: 'bg-slate-50 text-slate-700 border-slate-200' },
    loss: { label: 'Merma', color: 'bg-amber-50 text-amber-700 border-amber-200/50' },
    expired: { label: 'Vencido', color: 'bg-rose-50 text-rose-700 border-rose-200/50' },
}

export function KardexReport({ products }: Props) {
    const now = new Date()
    const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`
    const firstDay = today

    const [filters, setFilters] = useState({ product_id: '', type: '', date_from: firstDay, date_to: today })
    const [data, setData] = useState<KardexRow[]>([])
    const [loading, setLoading] = useState(false)

    function buildQuery() {
        const p = new URLSearchParams()

        if (filters.product_id) {
            p.set('product_id', filters.product_id)
        }

        if (filters.type) {
            p.set('type', filters.type)
        }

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
            const res = await fetch(`/reports/preview/kardex?${buildQuery()}`)
            const json = await res.json()
            setData(json.data)
        } finally {
            setLoading(false)
        }
    }

    const filterEl = (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-2">
            <div className="space-y-1">
                <Label className="text-[11px] font-medium text-slate-500">Producto específico</Label>
                <Select value={filters.product_id || 'all'} onValueChange={(v) => setFilters({ ...filters, product_id: v === 'all' ? '' : v })}>
                    <SelectTrigger className="w-full h-8 text-xs border-slate-200 bg-white shadow-xs focus:ring-[#004f7d]/20 focus:border-[#004f7d]">
                        <SelectValue placeholder="Todos" />
                    </SelectTrigger>
                    <SelectContent>
                        <SelectItem value="all">Todos los ítems</SelectItem>
                        {products.map((p) => <SelectItem key={p.id} value={p.id.toString()}>{p.name}</SelectItem>)}
                    </SelectContent>
                </Select>
            </div>
            <div className="space-y-1">
                <Label className="text-[11px] font-medium text-slate-500">Tipo de transacción</Label>
                <Select value={filters.type || 'all'} onValueChange={(v) => setFilters({ ...filters, type: v === 'all' ? '' : v })}>
                    <SelectTrigger className="w-full h-8 text-xs border-slate-200 bg-white shadow-xs focus:ring-[#004f7d]/20 focus:border-[#004f7d]">
                        <SelectValue placeholder="Todos" />
                    </SelectTrigger>
                    <SelectContent>
                        <SelectItem value="all">Todos los movimientos</SelectItem>
                        {Object.entries(TYPE_CONFIG).map(([k, v]) => <SelectItem key={k} value={k}>{v.label}</SelectItem>)}
                    </SelectContent>
                </Select>
            </div>
            <div className="space-y-1">
                <Label className="text-[11px] font-medium text-slate-500">Desde el</Label>
                <Input type="date" value={filters.date_from} onChange={(e) => setFilters({ ...filters, date_from: e.target.value })} className="h-8 text-xs border-slate-200 bg-white shadow-xs focus:ring-[#004f7d]/20 focus:border-[#004f7d]" />
            </div>
            <div className="space-y-1">
                <Label className="text-[11px] font-medium text-slate-500">Hasta el</Label>
                <Input type="date" value={filters.date_to} onChange={(e) => setFilters({ ...filters, date_to: e.target.value })} className="h-8 text-xs border-slate-200 bg-white shadow-xs focus:ring-[#004f7d]/20 focus:border-[#004f7d]" />
            </div>
        </div>
    )

    const previewEl = (
        <Table>
            <TableHeader>
                <TableRow className="bg-slate-50/70 hover:bg-slate-50/70 border-b border-slate-200">
                    <TableHead className="font-semibold text-xs py-3 text-slate-700">Fecha / Hora</TableHead>
                    <TableHead className="font-semibold text-xs py-3 text-slate-700">Operación</TableHead>
                    <TableHead className="font-semibold text-xs py-3 text-slate-700">Producto</TableHead>
                    <TableHead className="font-semibold text-xs py-3 text-slate-700">Lote</TableHead>
                    <TableHead className="font-semibold text-xs py-3 text-slate-700">Referencia</TableHead>
                    <TableHead className="font-semibold text-xs py-3 text-center text-slate-700">Cantidad</TableHead>
                    <TableHead className="font-semibold text-xs py-3 text-center text-slate-700">Stock Previo</TableHead>
                    <TableHead className="font-semibold text-xs py-3 text-center text-slate-700">Stock Kárdex</TableHead>
                    <TableHead className="font-semibold text-xs py-3 text-slate-700">Operador</TableHead>
                </TableRow>
            </TableHeader>
            <TableBody>
                {data.map((row, i) => {
                    const cfg = TYPE_CONFIG[row.type] || { label: row.type, color: 'bg-slate-100 text-slate-800' }

                    return (
                        <TableRow key={i} className="hover:bg-slate-50/60 transition-colors border-b border-slate-100 text-xs">
                            <TableCell className="text-slate-500 whitespace-nowrap py-3">{row.date}</TableCell>
                            <TableCell className="py-3">
                                <Badge variant="outline" className={`text-[10px] font-medium px-2 py-0.5 rounded-md border ${cfg.color}`}>
                                    {cfg.label}
                                </Badge>
                            </TableCell>
                            <TableCell className="font-medium text-slate-900 py-3">{row.product}</TableCell>
                            <TableCell className="text-slate-500 font-mono text-[11px] py-3">{row.batch || '-'}</TableCell>
                            <TableCell className="font-mono text-slate-400 text-[11px] py-3">{row.reference}</TableCell>
                            <TableCell className={`text-center font-bold py-3 ${row.quantity > 0 ? 'text-emerald-600' : 'text-rose-600'}`}>
                                {row.quantity > 0 ? `+${row.quantity}` : row.quantity}
                            </TableCell>
                            <TableCell className="text-center text-slate-400 py-3">{row.stock_before}</TableCell>
                            <TableCell className="text-center font-bold text-slate-950 py-3">{row.stock_after}</TableCell>
                            <TableCell className="text-slate-500 py-3">{row.user}</TableCell>
                        </TableRow>
                    )
                })}
            </TableBody>
        </Table>
    )

    return (
        <ReportWrapper
            title="Kardex e Historial de Movimientos"
            description="Auditoría completa e histórica sobre transacciones de stock, mermas, traslados y ajustes"
            icon={<ClipboardList className="h-5 w-5" />}
            filters={filterEl}
            preview={previewEl}
            previewUrl={`/reports/preview/kardex?${buildQuery()}`}
            pdfUrl={`/reports/kardex/pdf?${buildQuery()}`}
            excelUrl={`/reports/kardex/excel?${buildQuery()}`}
            hasData={data.length > 0}
            total={data.length}
            onPreview={handlePreview}
            loading={loading}
        />
    )
}
