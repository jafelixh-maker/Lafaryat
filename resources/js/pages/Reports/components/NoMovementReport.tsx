import { AlertTriangle } from 'lucide-react'
import { useState } from 'react'
import { Label } from '@/components/ui/label'
import {
    Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@/components/ui/select'
import {
    Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from '@/components/ui/table'
import { ReportWrapper } from './ReportWrapper'

interface NoMovementRow {
    name: string; category: string; laboratory: string
    current_stock: number; sale_price: number
    stock_value: number; last_movement: string
}

const DAYS_OPTIONS = [
    { value: '15', label: 'Inactividad Corta (15+ días)' },
    { value: '30', label: 'Estancamiento Regular (30+ días)' },
    { value: '60', label: 'Alerta Crítica (60+ días)' },
    { value: '90', label: 'Inmovilizado de Alto Riesgo (90+ días)' },
]

export function NoMovementReport() {
    const [days, setDays] = useState('30')
    const [data, setData] = useState<NoMovementRow[]>([])
    const [loading, setLoading] = useState(false)

    async function handlePreview() {
        setLoading(true)

        try {
            const res = await fetch(`/reports/preview/no-movement?days=${days}`)
            const json = await res.json()
            setData(json.data)
        } finally {
            setLoading(false)
        }
    }

    const totalValue = data.reduce((sum, r) => sum + r.stock_value, 0)

    const filterEl = (
        <div className="space-y-5">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="space-y-1.5">
                    <Label className="text-xs font-semibold text-slate-700">Métrica de Inactividad</Label>
                    <Select value={days} onValueChange={setDays}>
                        <SelectTrigger className="w-full h-9 text-xs border-slate-200 bg-white shadow-xs focus:ring-[#004f7d]/20 focus:border-[#004f7d]">
                            <SelectValue placeholder="Seleccione umbral" />
                        </SelectTrigger>
                        <SelectContent>
                            {DAYS_OPTIONS.map((o) => <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>)}
                        </SelectContent>
                    </Select>
                </div>
            </div>

            {data.length > 0 && (
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4 pt-1 animate-in fade-in duration-300">
                    <div className="rounded-xl border border-rose-200/60 border-l-4 border-l-rose-500 bg-rose-50/40 p-4 shadow-xs">
                        <p className="text-[10px] uppercase tracking-wider font-semibold text-rose-900/80">Valor del stock sin movimiento (precio de venta)</p>
                        <p className="text-2xl font-bold mt-1 text-rose-950 tracking-tight">S/ {totalValue.toFixed(2)}</p>
                    </div>
                </div>
            )}
        </div>
    )

    const previewEl = (
        <Table>
            <TableHeader>
                <TableRow className="bg-slate-50/70 hover:bg-slate-50/70 border-b border-slate-200">
                    <TableHead className="font-semibold text-xs py-3 text-slate-700">Producto Estancado</TableHead>
                    <TableHead className="font-semibold text-xs py-3 text-slate-700">Categoría</TableHead>
                    <TableHead className="font-semibold text-xs py-3 text-slate-700">Laboratorio</TableHead>
                    <TableHead className="font-semibold text-xs py-3 text-center text-slate-700">Stock Detenido</TableHead>
                    <TableHead className="font-semibold text-xs py-3 text-right text-slate-700">Precio Regular</TableHead>
                    <TableHead className="font-semibold text-xs py-3 text-right text-slate-700">Costo de Retención</TableHead>
                    <TableHead className="font-semibold text-xs py-3 text-slate-700">Última Salida Operada</TableHead>
                </TableRow>
            </TableHeader>
            <TableBody>
                {data.map((row, i) => (
                    <TableRow key={i} className="hover:bg-slate-50/60 transition-colors border-b border-slate-100 text-xs">
                        <TableCell className="font-medium text-slate-900 py-3">{row.name}</TableCell>
                        <TableCell className="text-slate-500 py-3">{row.category}</TableCell>
                        <TableCell className="text-slate-500 py-3">{row.laboratory}</TableCell>
                        <TableCell className="text-center font-semibold text-slate-800 py-3">{row.current_stock}</TableCell>
                        <TableCell className="text-right text-slate-600 py-3">S/ {row.sale_price.toFixed(2)}</TableCell>
                        <TableCell className="text-right font-bold text-rose-700 py-3">S/ {row.stock_value.toFixed(2)}</TableCell>
                        <TableCell className="text-slate-400 font-mono text-[11px] py-3">{row.last_movement || 'Sin registro histórico'}</TableCell>
                    </TableRow>
                ))}
            </TableBody>
        </Table>
    )

    return (
        <ReportWrapper
            title="Productos sin Rotación Comercial"
            description="Auditoría preventiva sobre capital estancado en bodega sin tracción ni demanda comercial"
            icon={<AlertTriangle className="h-5 w-5 text-amber-600" />}
            filters={filterEl}
            preview={previewEl}
            previewUrl={`/reports/preview/no-movement?days=${days}`}
            pdfUrl={`/reports/no-movement/pdf?days=${days}`}
            excelUrl={`/reports/no-movement/excel?days=${days}`}
            hasData={data.length > 0}
            total={data.length}
            onPreview={handlePreview}
            loading={loading}
        />
    )
}
