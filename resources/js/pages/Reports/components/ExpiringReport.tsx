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
    { value: '7', label: '7 días' },
    { value: '15', label: '15 días' },
    { value: '30', label: '30 días' },
    { value: '60', label: '60 días' },
    { value: '90', label: '90 días' },
]

function getDaysClass(days: number) {
    if (days <= 7) {
        return 'bg-red-100 text-red-800 border-red-200'
    }

    if (days <= 30) {
        return 'bg-amber-100 text-amber-800 border-amber-200'
    }

    return 'bg-blue-50 text-blue-700 border-blue-100'
}

export function ExpiringReport() {
    const [days, setDays] = useState('90')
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
        <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
                <Label className="text-xs">Vencen en los próximos</Label>
                <Select value={days} onValueChange={setDays}>
                    <SelectTrigger className="h-8 text-xs"><SelectValue /></SelectTrigger>
                    <SelectContent>
                        {DAYS_OPTIONS.map((d) => (
                            <SelectItem key={d.value} value={d.value}>{d.label}</SelectItem>
                        ))}
                    </SelectContent>
                </Select>
            </div>
            {data.length > 0 && (
                <div className="flex items-end gap-3">
                    {[
                        { label: '≤ 7 días', count: data.filter((r) => r.days_left <= 7).length, color: 'bg-red-50 text-red-700' },
                        { label: '≤ 30 días', count: data.filter((r) => r.days_left <= 30).length, color: 'bg-amber-50 text-amber-700' },
                        { label: 'Total', count: data.length, color: 'bg-gray-50 text-gray-700' },
                    ].map((s) => (
                        <div key={s.label} className={`flex-1 rounded-lg px-3 py-2 text-center ${s.color}`}>
                            <p className="text-lg font-bold">{s.count}</p>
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
                    <TableHead>Producto</TableHead>
                    <TableHead>Categoría</TableHead>
                    <TableHead>Laboratorio</TableHead>
                    <TableHead>Nº Lote</TableHead>
                    <TableHead>F. Vencimiento</TableHead>
                    <TableHead className="text-center">Días restantes</TableHead>
                    <TableHead className="text-center">Stock</TableHead>
                </TableRow>
            </TableHeader>
            <TableBody>
                {data.map((row, i) => (
                    <TableRow key={i} className="text-xs">
                        <TableCell className="font-medium">{row.product}</TableCell>
                        <TableCell className="text-gray-500">{row.category}</TableCell>
                        <TableCell className="text-gray-500">{row.laboratory}</TableCell>
                        <TableCell className="font-mono">{row.batch_number}</TableCell>
                        <TableCell>{row.expiration_date}</TableCell>
                        <TableCell className="text-center">
                            <Badge variant="outline" className={`text-[10px] ${getDaysClass(row.days_left)}`}>
                                {row.days_left}d
                            </Badge>
                        </TableCell>
                        <TableCell className="text-center font-semibold">{row.quantity}</TableCell>
                    </TableRow>
                ))}
            </TableBody>
        </Table>
    )

    return (
        <ReportWrapper
            title="Lotes próximos a vencer"
            description="Lotes activos que vencen dentro del período seleccionado"
            icon={<CalendarX className="h-5 w-5 text-red-600" />}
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
