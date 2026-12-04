import { CalendarX } from 'lucide-react'
import { useState } from 'react'
import { Badge } from '@/components/ui/badge'
import { Label } from '@/components/ui/label'
import {
    Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@/components/ui/select'
import {
    Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from '@/components/ui/table'
import { ReportWrapper } from './ReportWrapper'

interface ExpiringRow {
    product: string; category: string; laboratory: string
    batch_number: string; expiration_date: string
    days_left: number; quantity: number
}

const DAYS_OPTIONS = [
    { value: '7', label: 'Línea Crítica (7 días)' },
    { value: '15', label: 'Próximas 2 semanas (15 días)' },
    { value: '30', label: 'Mensual corriente (30 días)' },
    { value: '60', label: 'Bimestral preventivo (60 días)' },
    { value: '90', label: 'Trimestral preventivo (90 días)' },
]

function getDaysClass(days: number) {
    if (days <= 7) {
        return 'bg-rose-50 text-rose-700 border-rose-200/70 font-bold'
    }

    if (days <= 30) {
        return 'bg-amber-50 text-amber-700 border-amber-200/70 font-semibold'
    }

    return 'bg-blue-50 text-blue-700 border-blue-200/50'
}

export function ExpiringReport() {
    const [days, setDays] = useState('30')
    const [data, setData] = useState<ExpiringRow[]>([])
    const [loading, setLoading] = useState(false)

    async function handlePreview() {
        setLoading(true)

        try {
            const res = await fetch(`/reports/preview/expiring?days=${days}`)
            const json = await res.json()
            setData(json.data)
        } finally {
            setLoading(false)
        }
    }

    const filterEl = (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
            <div className="space-y-1.5 md:col-start-1">
                <Label className="text-[11px] font-medium text-slate-500">Horizonte Temporal de Vencimiento</Label>
                <Select value={days} onValueChange={setDays}>
                    <SelectTrigger className="w-full h-8 text-xs border-slate-200 bg-white shadow-xs focus:ring-[#004f7d]/20 focus:border-[#004f7d]">
                        <SelectValue placeholder="Seleccione período" />
                    </SelectTrigger>
                    <SelectContent>
                        {DAYS_OPTIONS.map((o) => <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>)}
                    </SelectContent>
                </Select>
            </div>
        </div>
    )

    const previewEl = (
        <Table>
            <TableHeader>
                <TableRow className="bg-slate-50/70 hover:bg-slate-50/70 border-b border-slate-200">
                    <TableHead className="font-semibold text-xs py-3 text-slate-700">Producto Comprometido</TableHead>
                    <TableHead className="font-semibold text-xs py-3 text-slate-700">Categoría</TableHead>
                    <TableHead className="font-semibold text-xs py-3 text-slate-700">Laboratorio</TableHead>
                    <TableHead className="font-semibold text-xs py-3 text-slate-700">Número de Lote</TableHead>
                    <TableHead className="font-semibold text-xs py-3 text-slate-700">Fecha Vencimiento</TableHead>
                    <TableHead className="font-semibold text-xs py-3 text-center text-slate-700">Plazo Restante</TableHead>
                    <TableHead className="font-semibold text-xs py-3 text-center text-slate-700">Cantidad en Lote</TableHead>
                </TableRow>
            </TableHeader>
            <TableBody>
                {data.map((row, i) => (
                    <TableRow key={i} className="hover:bg-slate-50/60 transition-colors border-b border-slate-100 text-xs">
                        <TableCell className="font-medium text-slate-900 py-3">{row.product}</TableCell>
                        <TableCell className="text-slate-500 py-3">{row.category}</TableCell>
                        <TableCell className="text-slate-500 py-3">{row.laboratory}</TableCell>
                        <TableCell className="font-mono text-slate-400 text-[11px] py-3">{row.batch_number}</TableCell>
                        <TableCell className="text-slate-600 font-medium py-3">{row.expiration_date}</TableCell>
                        <TableCell className="text-center py-3">
                            <Badge variant="outline" className={`text-[10px] px-2 py-0.5 rounded-md border ${getDaysClass(row.days_left)}`}>
                                {row.days_left} días
                            </Badge>
                        </TableCell>
                        <TableCell className="text-center font-bold text-slate-950 py-3">{row.quantity}</TableCell>
                    </TableRow>
                ))}
            </TableBody>
        </Table>
    )

    return (
        <ReportWrapper
            title="Lotes Próximos a Vencer"
            description="Control de trazabilidad de fechas críticas para retiro oportuno de anaqueles o promociones líquidas"
            icon={<CalendarX className="h-5 w-5" />}
            filters={filterEl}
            preview={previewEl}
            previewUrl={`/reports/preview/expiring?days=${days}`}
            pdfUrl={`/reports/expiring/pdf?days=${days}`}
            excelUrl={`/reports/expiring/excel?days=${days}`}
            hasData={data.length > 0}
            total={data.length}
            onPreview={handlePreview}
            loading={loading}
        />
    )
}
