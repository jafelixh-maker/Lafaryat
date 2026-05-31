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
    entry: { label: 'Ingreso', color: 'bg-green-100 text-green-800 border-green-200' },
    exit: { label: 'Venta', color: 'bg-red-100 text-red-800 border-red-200' },
    transfer: { label: 'Transferencia', color: 'bg-blue-100 text-blue-800 border-blue-200' },
    loss: { label: 'Merma', color: 'bg-orange-100 text-orange-800 border-orange-200' },
    expired: { label: 'Vencimiento', color: 'bg-red-100 text-red-800 border-red-200' },
    adjustment: { label: 'Ajuste', color: 'bg-gray-100 text-gray-700 border-gray-200' },
}

const MOVEMENT_TYPES = [
    { value: 'entry', label: 'Ingreso' },
    { value: 'exit', label: 'Venta' },
    { value: 'transfer', label: 'Transferencia' },
    { value: 'loss', label: 'Merma' },
    { value: 'expired', label: 'Vencimiento' },
    { value: 'adjustment', label: 'Ajuste' },
]

export function KardexReport({ products }: Props) {
    const [filters, setFilters] = useState({
        product_id: '', type: '',
        date_from: '', date_to: '',
    })
    const [data, setData] = useState<KardexRow[]>([])
    const [total, setTotal] = useState(0)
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
            setTotal(json.total)
        } finally {
            setLoading(false)
        }
    }

    const filterEl = (
        <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
                <Label className="text-xs">Producto</Label>
                <Select value={filters.product_id || 'all'} onValueChange={(v) => setFilters({ ...filters, product_id: v === 'all' ? '' : v })}>
                    <SelectTrigger className="h-8 text-xs"><SelectValue placeholder="Todos los productos" /></SelectTrigger>
                    <SelectContent>
                        <SelectItem value="all">Todos los productos</SelectItem>
                        {products.map((p) => <SelectItem key={p.id} value={p.id.toString()}>{p.name}</SelectItem>)}
                    </SelectContent>
                </Select>
            </div>
            <div className="space-y-1.5">
                <Label className="text-xs">Tipo de movimiento</Label>
                <Select value={filters.type || 'all'} onValueChange={(v) => setFilters({ ...filters, type: v === 'all' ? '' : v })}>
                    <SelectTrigger className="h-8 text-xs"><SelectValue placeholder="Todos los tipos" /></SelectTrigger>
                    <SelectContent>
                        <SelectItem value="all">Todos los tipos</SelectItem>
                        {MOVEMENT_TYPES.map((t) => <SelectItem key={t.value} value={t.value}>{t.label}</SelectItem>)}
                    </SelectContent>
                </Select>
            </div>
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
            {total > 0 && (
                <div className="col-span-2 text-xs text-gray-500">
                    Mostrando los primeros 200 registros de {total} total
                </div>
            )}
        </div>
    )

    const previewEl = (
        <Table>
            <TableHeader>
                <TableRow className="bg-gray-50 text-xs">
                    <TableHead>Fecha</TableHead>
                    <TableHead>Tipo</TableHead>
                    <TableHead>Producto</TableHead>
                    <TableHead>Lote</TableHead>
                    <TableHead>Referencia</TableHead>
                    <TableHead className="text-center">Cantidad</TableHead>
                    <TableHead className="text-center">Antes</TableHead>
                    <TableHead className="text-center">Después</TableHead>
                    <TableHead>Usuario</TableHead>
                </TableRow>
            </TableHeader>
            <TableBody>
                {data.map((row, i) => {
                    const config = TYPE_CONFIG[row.type]

                    return (
                        <TableRow key={i} className="text-xs">
                            <TableCell className="font-mono text-gray-600">{row.date}</TableCell>
                            <TableCell>
                                <Badge variant="outline" className={`text-[10px] ${config?.color ?? ''}`}>
                                    {config?.label ?? row.type}
                                </Badge>
                            </TableCell>
                            <TableCell className="font-medium max-w-[160px] truncate">{row.product}</TableCell>
                            <TableCell className="font-mono text-gray-500">{row.batch}</TableCell>
                            <TableCell className="font-mono text-gray-400">{row.reference}</TableCell>
                            <TableCell className={`text-center font-semibold ${row.quantity > 0 ? 'text-green-600' : 'text-red-600'}`}>
                                {row.quantity > 0 ? '+' : ''}{row.quantity}
                            </TableCell>
                            <TableCell className="text-center text-gray-500">{row.stock_before}</TableCell>
                            <TableCell className="text-center font-semibold">{row.stock_after}</TableCell>
                            <TableCell className="text-gray-500">{row.user}</TableCell>
                        </TableRow>
                    )
                })}
            </TableBody>
        </Table>
    )

    return (
        <ReportWrapper
            title="Kardex — Historial de movimientos"
            description="Todos los movimientos de stock filtrados por producto, tipo y rango de fechas"
            icon={<ClipboardList className="h-5 w-5 text-blue-600" />}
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
