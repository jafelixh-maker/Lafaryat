import { FlaskConical } from 'lucide-react'
import { useState } from 'react'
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
    laboratories: SelectOption[]
}

interface LabRow {
    name: string; ruc: string; products: number
    total_entries: number; total_purchased: number
}

export function LaboratoryReport({ laboratories }: Props) {
    const today = new Date().toISOString().split('T')[0]
    const firstDay = new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString().split('T')[0]

    const [filters, setFilters] = useState({
        laboratory_id: '', date_from: firstDay, date_to: today,
    })
    const [data, setData] = useState<LabRow[]>([])
    const [loading, setLoading] = useState(false)

    function buildQuery() {
        const p = new URLSearchParams()

        if (filters.laboratory_id) {
            p.set('laboratory_id', filters.laboratory_id)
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
            const res = await fetch(`/reports/preview/laboratory?${buildQuery()}`)
            const json = await res.json()
            setData(json.data)
        } finally {
            setLoading(false)
        }
    }

    const totalPurchased = data.reduce((sum, r) => sum + r.total_purchased, 0)

    const filterEl = (
        <div className="space-y-3">
            <div className="grid grid-cols-3 gap-3">
                <div className="space-y-1.5">
                    <Label className="text-xs">Laboratorio</Label>
                    <Select
                        value={filters.laboratory_id || 'all'}
                        onValueChange={(v) => setFilters({ ...filters, laboratory_id: v === 'all' ? '' : v })}
                    >
                        <SelectTrigger className="h-8 text-xs"><SelectValue placeholder="Todos" /></SelectTrigger>
                        <SelectContent>
                            <SelectItem value="all">Todos los laboratorios</SelectItem>
                            {laboratories.map((l) => (
                                <SelectItem key={l.id} value={l.id.toString()}>{l.name}</SelectItem>
                            ))}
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
            </div>
            {data.length > 0 && (
                <div className="flex gap-3">
                    <div className="flex-1 rounded-lg px-3 py-2 text-center bg-blue-50 text-blue-700">
                        <p className="text-lg font-bold">{data.length}</p>
                        <p className="text-[10px]">Laboratorios</p>
                    </div>
                    <div className="flex-1 rounded-lg px-3 py-2 text-center bg-green-50 text-green-700">
                        <p className="text-base font-bold">S/ {totalPurchased.toFixed(2)}</p>
                        <p className="text-[10px]">Total comprado en período</p>
                    </div>
                </div>
            )}
        </div>
    )

    const previewEl = (
        <Table>
            <TableHeader>
                <TableRow className="bg-gray-50 text-xs">
                    <TableHead>Laboratorio</TableHead>
                    <TableHead>RUC</TableHead>
                    <TableHead className="text-center">Productos</TableHead>
                    <TableHead className="text-center">Ingresos en período</TableHead>
                    <TableHead className="text-right">Total comprado</TableHead>
                </TableRow>
            </TableHeader>
            <TableBody>
                {data.map((row, i) => (
                    <TableRow key={i} className="text-xs">
                        <TableCell className="font-medium">{row.name}</TableCell>
                        <TableCell className="font-mono text-gray-500">{row.ruc}</TableCell>
                        <TableCell className="text-center">{row.products}</TableCell>
                        <TableCell className="text-center">{row.total_entries}</TableCell>
                        <TableCell className="text-right font-semibold">
                            S/ {row.total_purchased.toFixed(2)}
                        </TableCell>
                    </TableRow>
                ))}
            </TableBody>
        </Table>
    )

    return (
        <ReportWrapper
            title="Reporte por laboratorio / proveedor"
            description="Resumen de compras y productos por laboratorio en el período"
            icon={<FlaskConical className="h-5 w-5 text-blue-600" />}
            filters={filterEl}
            preview={previewEl}
            previewUrl={`/reports/preview/laboratory?${buildQuery()}`}
            pdfUrl={`/reports/laboratory/pdf?${buildQuery()}`}
            excelUrl={`/reports/laboratory/excel?${buildQuery()}`}
            hasData={data.length > 0}
            total={data.length}
            onPreview={handlePreview}
            loading={loading}
        />
    )
}
