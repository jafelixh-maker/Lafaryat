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
    sale: 'Venta', transfer: 'Transferencia', loss: 'Merma', expired: 'Baja',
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
            setData(json.departures)
            setSummary(json.summary)
        } finally {
            setLoading(false)
        }
    }

    const filterEl = (
        <div className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                    <Label className="text-xs">Fecha desde</Label>
                    <Input type="date" className="h-8 text-xs" value={filters.date_from}
                        onChange={(e) => setFilters({ ...filters, date_from: e.target.value })} />
                </div>
                <div className="space-y-1.5">
                    <Label className="text-xs">Fecha hasta</Label>
                    <Input type="date" className="h-8 text-xs" value={filters.date_to}
                        onChange={(e) => setFilters({ ...filters, date_to: e.target.value })} />
                </div>
            </div>
            {summary && (
                <div className="grid grid-cols-4 gap-3">
                    {[
                        { label: 'Total ventas', value: `S/ ${summary.total_sales.toFixed(2)}`, color: 'bg-green-50 text-green-700' },
                        { label: 'Total compras', value: `S/ ${summary.total_purchased.toFixed(2)}`, color: 'bg-blue-50 text-blue-700' },
                        { label: 'Nº salidas', value: summary.total_departures, color: 'bg-gray-50 text-gray-700' },
                        { label: 'Nº ingresos', value: summary.total_entries, color: 'bg-gray-50 text-gray-700' },
                    ].map((s) => (
                        <div key={s.label} className={`rounded-lg px-3 py-2 text-center ${s.color}`}>
                            <p className="text-base font-bold">{s.value}</p>
                            <p className="text-[10px]">{s.label}</p>
                        </div>
                    ))}
                </div>
            )}
        </div>
    )

    const previewEl = (
        <Table>
            <TableHeader>
                <TableRow className="bg-gray-50 text-xs">
                    <TableHead>Nº Salida</TableHead>
                    <TableHead>Fecha</TableHead>
                    <TableHead>Tipo</TableHead>
                    <TableHead>Cliente</TableHead>
                    <TableHead>Documento</TableHead>
                    <TableHead className="text-center">Ítems</TableHead>
                    <TableHead className="text-right">Total</TableHead>
                    <TableHead>Usuario</TableHead>
                </TableRow>
            </TableHeader>
            <TableBody>
                {data.map((row, i) => (
                    <TableRow key={i} className="text-xs">
                        <TableCell className="font-mono font-semibold">{row.number}</TableCell>
                        <TableCell>{row.date}</TableCell>
                        <TableCell>
                            <Badge variant="outline" className="text-[10px]">
                                {TYPE_LABELS[row.type] ?? row.type}
                            </Badge>
                        </TableCell>
                        <TableCell className="text-gray-700">{row.customer}</TableCell>
                        <TableCell className="font-mono text-gray-400">{row.document}</TableCell>
                        <TableCell className="text-center">{row.items}</TableCell>
                        <TableCell className="text-right font-semibold">
                            S/ {row.total.toFixed(2)}
                        </TableCell>
                        <TableCell className="text-gray-500">{row.user}</TableCell>
                    </TableRow>
                ))}
            </TableBody>
        </Table>
    )

    return (
        <ReportWrapper
            title="Reporte de ventas"
            description="Ingresos y salidas confirmados en el período seleccionado"
            icon={<TrendingUp className="h-5 w-5 text-green-600" />}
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
