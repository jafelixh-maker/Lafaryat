import { useState } from 'react'
import type { SelectOption } from '@/types'
import { Field, Filters, controlClass, money, td, th, todayIso } from './report-ui'
import { ReportWrapper } from './ReportWrapper'

interface Props {
    laboratories: SelectOption[]
}

interface LabRow {
    name: string; ruc: string; products: number
    total_entries: number; total_purchased: number
}

/** Compras (ingresos confirmados) por laboratorio en un período */
export function LaboratoryReport({ laboratories }: Props) {
    const today = todayIso()
    const [filters, setFilters] = useState({ laboratory_id: '', date_from: today, date_to: today })
    const [data, setData] = useState<LabRow[]>([])
    const [loading, setLoading] = useState(false)

    const query = new URLSearchParams(Object.entries(filters).filter(([, v]) => v)).toString()

    async function handlePreview() {
        setLoading(true)

        try {
            const json = await (await fetch(`/reports/preview/laboratory?${query}`)).json()
            setData(json.data)
        } finally {
            setLoading(false)
        }
    }

    const filterEl = (
        <Filters>
            <Field label="Laboratorio" className="min-w-72">
                <select value={filters.laboratory_id} onChange={(e) => setFilters({ ...filters, laboratory_id: e.target.value })} className={controlClass}>
                    <option value="">Todos</option>
                    {laboratories.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}
                </select>
            </Field>
            <Field label="Desde">
                <input type="date" value={filters.date_from} onChange={(e) => setFilters({ ...filters, date_from: e.target.value })} className={controlClass} />
            </Field>
            <Field label="Hasta">
                <input type="date" value={filters.date_to} onChange={(e) => setFilters({ ...filters, date_to: e.target.value })} className={controlClass} />
            </Field>
        </Filters>
    )

    const previewEl = (
        <table className="w-full min-w-[760px]">
            <thead>
                <tr>
                    <th className={th}>Laboratorio</th>
                    <th className={th}>RUC</th>
                    <th className={`${th} text-right`}>Productos</th>
                    <th className={`${th} text-right`}>Ingresos</th>
                    <th className={`${th} text-right`}>Total comprado</th>
                </tr>
            </thead>
            <tbody>
                {data.map((row, i) => (
                    <tr key={i}>
                        <td className={`${td} text-slate-900`}>{row.name}</td>
                        <td className={`${td} tabular-nums`}>{row.ruc}</td>
                        <td className={`${td} text-right tabular-nums`}>{row.products}</td>
                        <td className={`${td} text-right tabular-nums`}>{row.total_entries}</td>
                        <td className={`${td} text-right tabular-nums`}>{money(row.total_purchased)}</td>
                    </tr>
                ))}
            </tbody>
        </table>
    )

    return (
        <ReportWrapper
            title="Compras por laboratorio"
            description="Ingresos confirmados por laboratorio en el período"
            filters={filterEl}
            preview={previewEl}
            pdfUrl={`/reports/laboratory/pdf?${query}`}
            excelUrl={`/reports/laboratory/excel?${query}`}
            hasData={data.length > 0}
            total={data.length}
            onPreview={handlePreview}
            loading={loading}
        />
    )
}
