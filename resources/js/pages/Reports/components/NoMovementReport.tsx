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
    { value: '15', label: '15 días sin movimiento' },
    { value: '30', label: '30 días sin movimiento' },
    { value: '60', label: '60 días sin movimiento' },
    { value: '90', label: '90 días sin movimiento' },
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
        <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
                <Label className="text-xs">Período sin movimiento</Label>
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
                    <div className="flex-1 rounded-lg px-3 py-2 text-center bg-orange-50 text-orange-700">
                        <p className="text-lg font-bold">{data.length}</p>
                        <p className="text-[10px]">Productos sin rotación</p>
                    </div>
                    <div className="flex-1 rounded-lg px-3 py-2 text-center bg-red-50 text-red-700">
                        <p className="text-base font-bold">S/ {totalValue.toFixed(2)}</p>
                        <p className="text-[10px]">Valor inmovilizado</p>
                    </div>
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
                    <TableHead className="text-center">Stock</TableHead>
                    <TableHead className="text-right">P. Venta</TableHead>
                    <TableHead className="text-right">Valor stock</TableHead>
                    <TableHead>Último movimiento</TableHead>
                </TableRow>
            </TableHeader>
            <TableBody>
                {data.map((row, i) => (
                    <TableRow key={i} className="text-xs">
                        <TableCell className="font-medium">{row.name}</TableCell>
                        <TableCell className="text-gray-500">{row.category}</TableCell>
                        <TableCell className="text-gray-500">{row.laboratory}</TableCell>
                        <TableCell className="text-center font-semibold">{row.current_stock}</TableCell>
                        <TableCell className="text-right">S/ {row.sale_price.toFixed(2)}</TableCell>
                        <TableCell className="text-right font-semibold text-orange-600">
                            S/ {row.stock_value.toFixed(2)}
                        </TableCell>
                        <TableCell className="text-gray-400">{row.last_movement}</TableCell>
                    </TableRow>
                ))}
            </TableBody>
        </Table>
    )

    return (
        <ReportWrapper
            title="Productos sin rotación"
            description="Productos con stock disponible pero sin movimientos en el período"
            icon={<AlertTriangle className="h-5 w-5 text-orange-600" />}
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
