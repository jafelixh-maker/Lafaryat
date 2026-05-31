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
    'Normal': 'bg-green-100 text-green-800 border-green-200',
    'Stock bajo': 'bg-amber-100 text-amber-800 border-amber-200',
    'Sin stock': 'bg-red-100 text-red-800 border-red-200',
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
        <div className="grid grid-cols-3 gap-3">
            <div className="space-y-1.5">
                <Label className="text-xs">Categoría</Label>
                <Select value={filters.category_id || 'all'} onValueChange={(v) => setFilters({ ...filters, category_id: v === 'all' ? '' : v })}>
                    <SelectTrigger className="h-8 text-xs"><SelectValue placeholder="Todas" /></SelectTrigger>
                    <SelectContent>
                        <SelectItem value="all">Todas las categorías</SelectItem>
                        {categories.map((c) => <SelectItem key={c.id} value={c.id.toString()}>{c.name}</SelectItem>)}
                    </SelectContent>
                </Select>
            </div>
            <div className="space-y-1.5">
                <Label className="text-xs">Laboratorio</Label>
                <Select value={filters.laboratory_id || 'all'} onValueChange={(v) => setFilters({ ...filters, laboratory_id: v === 'all' ? '' : v })}>
                    <SelectTrigger className="h-8 text-xs"><SelectValue placeholder="Todos" /></SelectTrigger>
                    <SelectContent>
                        <SelectItem value="all">Todos los laboratorios</SelectItem>
                        {laboratories.map((l) => <SelectItem key={l.id} value={l.id.toString()}>{l.name}</SelectItem>)}
                    </SelectContent>
                </Select>
            </div>
            <div className="space-y-1.5">
                <Label className="text-xs">Estado de stock</Label>
                <Select value={filters.status || 'all'} onValueChange={(v) => setFilters({ ...filters, status: v === 'all' ? '' : v })}>
                    <SelectTrigger className="h-8 text-xs"><SelectValue placeholder="Todos" /></SelectTrigger>
                    <SelectContent>
                        <SelectItem value="all">Todos</SelectItem>
                        <SelectItem value="normal">Normal</SelectItem>
                        <SelectItem value="low_stock">Stock bajo</SelectItem>
                        <SelectItem value="out_of_stock">Sin stock</SelectItem>
                    </SelectContent>
                </Select>
            </div>
            {summary && (
                <div className="col-span-3 flex gap-3">
                    {[
                        { label: 'Total', value: summary.total, color: 'bg-gray-100' },
                        { label: 'Normal', value: summary.normal, color: 'bg-green-50' },
                        { label: 'Stock bajo', value: summary.low_stock, color: 'bg-amber-50' },
                        { label: 'Sin stock', value: summary.out, color: 'bg-red-50' },
                    ].map((s) => (
                        <div key={s.label} className={`flex-1 rounded-lg px-3 py-2 text-center ${s.color}`}>
                            <p className="text-lg font-bold text-gray-900">{s.value}</p>
                            <p className="text-xs text-gray-500">{s.label}</p>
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
                    <TableHead>Producto</TableHead>
                    <TableHead>Categoría</TableHead>
                    <TableHead>Laboratorio</TableHead>
                    <TableHead>SKU</TableHead>
                    <TableHead className="text-center">Stock actual</TableHead>
                    <TableHead className="text-center">Stock mín.</TableHead>
                    <TableHead className="text-right">P. Venta</TableHead>
                    <TableHead>Estado</TableHead>
                </TableRow>
            </TableHeader>
            <TableBody>
                {data.map((row, i) => (
                    <TableRow key={i} className="text-xs">
                        <TableCell className="font-medium">{row.name}</TableCell>
                        <TableCell className="text-gray-500">{row.category}</TableCell>
                        <TableCell className="text-gray-500">{row.laboratory}</TableCell>
                        <TableCell className="font-mono text-gray-400">{row.sku}</TableCell>
                        <TableCell className="text-center font-semibold">{row.current_stock}</TableCell>
                        <TableCell className="text-center text-gray-400">{row.min_stock}</TableCell>
                        <TableCell className="text-right">S/ {row.sale_price}</TableCell>
                        <TableCell>
                            <Badge variant="outline" className={`text-[10px] ${STATUS_CLASS[row.status] ?? ''}`}>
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
            title="Stock actual"
            description="Inventario completo con filtros por categoría, laboratorio y estado"
            icon={<Package className="h-5 w-5 text-blue-600" />}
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
