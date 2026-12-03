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

    const [filters, setFilters] = useState({ laboratory_id: '', date_from: firstDay, date_to: today })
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

    const filterEl = (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
            <div className="space-y-1.5">
                <Label className="text-xs font-semibold text-slate-700">Filtro por Proveedor / Laboratorio</Label>
                <Select value={filters.laboratory_id || 'all'} onValueChange={(v) => setFilters({ ...filters, laboratory_id: v === 'all' ? '' : v })}>
                    <SelectTrigger className="w-full h-9 text-xs border-slate-200 bg-white shadow-xs focus:ring-[#004f7d]/20 focus:border-[#004f7d]">
                        <SelectValue placeholder="Todos" />
                    </SelectTrigger>
                    <SelectContent>
                        <SelectItem value="all">Todos los proveedores contratados</SelectItem>
                        {laboratories.map((l) => <SelectItem key={l.id} value={l.id.toString()}>{l.name}</SelectItem>)}
                    </SelectContent>
                </Select>
            </div>
            <div className="space-y-1.5">
                <Label className="text-xs font-semibold text-slate-700">Rango Inicial</Label>
                <Input type="date" value={filters.date_from} onChange={(e) => setFilters({ ...filters, date_from: e.target.value })} className="h-9 text-xs border-slate-200 bg-white shadow-xs focus:ring-[#004f7d]/20 focus:border-[#004f7d]" />
            </div>
            <div className="space-y-1.5">
                <Label className="text-xs font-semibold text-slate-700">Rango de Cierre</Label>
                <Input type="date" value={filters.date_to} onChange={(e) => setFilters({ ...filters, date_to: e.target.value })} className="h-9 text-xs border-slate-200 bg-white shadow-xs focus:ring-[#004f7d]/20 focus:border-[#004f7d]" />
            </div>
        </div>
    )

    const previewEl = (
        <Table>
            <TableHeader>
                <TableRow className="bg-slate-50/70 hover:bg-slate-50/70 border-b border-slate-200">
                    <TableHead className="font-semibold text-xs py-3 text-slate-700">Razón Social / Laboratorio</TableHead>
                    <TableHead className="font-semibold text-xs py-3 text-slate-700">Identificación RUC</TableHead>
                    <TableHead className="font-semibold text-xs py-3 text-center text-slate-700">Productos Suministrados</TableHead>
                    <TableHead className="font-semibold text-xs py-3 text-center text-slate-700">Órdenes Ejecutadas</TableHead>
                    <TableHead className="font-semibold text-xs py-3 text-right text-slate-700">Inversión Adquisición</TableHead>
                </TableRow>
            </TableHeader>
            <TableBody>
                {data.map((row, i) => (
                    <TableRow key={i} className="hover:bg-slate-50/60 transition-colors border-b border-slate-100 text-xs">
                        <TableCell className="font-medium text-slate-900 py-3">{row.name}</TableCell>
                        <TableCell className="font-mono text-slate-400 text-[11px] py-3">{row.ruc}</TableCell>
                        <TableCell className="text-center text-slate-600 py-3">{row.products}</TableCell>
                        <TableCell className="text-center text-slate-600 py-3">{row.total_entries}</TableCell>
                        <TableCell className="text-right font-bold text-slate-950 py-3">
                            S/ {row.total_purchased.toFixed(2)}
                        </TableCell>
                    </TableRow>
                ))}
            </TableBody>
        </Table>
    )

    return (
        <ReportWrapper
            title="Consolidado de Compras por Laboratorio"
            description="Balance comercial agregado de volúmenes de adquisición física e inyección de gasto por marcas"
            icon={<FlaskConical className="h-5 w-5" />}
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
