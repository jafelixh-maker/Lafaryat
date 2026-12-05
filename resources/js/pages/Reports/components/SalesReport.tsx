import { useState } from 'react'
import { Field, Filters, Totals, controlClass, money, td, th, todayIso } from './report-ui'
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
    sale: 'Venta', transfer: 'Transferencia', loss: 'Merma', expired: 'Baja por vencimiento',
}

export function SalesReport() {
    const today = todayIso()
    const [filters, setFilters] = useState({ date_from: today, date_to: today })
    const [data, setData] = useState<SaleRow[]>([])
    const [summary, setSummary] = useState<Summary | null>(null)
    const [loading, setLoading] = useState(false)

    const query = new URLSearchParams(Object.entries(filters).filter(([, v]) => v)).toString()

    async function handlePreview() {
        setLoading(true)

        try {
            const json = await (await fetch(`/reports/preview/sales?${query}`)).json()
            setData(json.departures ?? [])
            setSummary(json.summary)
        } finally {
            setLoading(false)
        }
    }

    const filterEl = (
        <>
            <Filters>
                <Field label="Desde">
                    <input type="date" value={filters.date_from} onChange={(e) => setFilters({ ...filters, date_from: e.target.value })} className={controlClass} />
                </Field>
                <Field label="Hasta">
                    <input type="date" value={filters.date_to} onChange={(e) => setFilters({ ...filters, date_to: e.target.value })} className={controlClass} />
                </Field>
            </Filters>
            {summary && (
                <Totals items={[
                    { label: 'Salidas', value: summary.total_departures },
                    { label: 'Importe', value: money(summary.total_sales) },
                    { label: 'Ingresos en el período', value: summary.total_entries },
                ]} />
            )}
        </>
    )

    const previewEl = (
        <table className="w-full min-w-[900px]">
            <thead>
                <tr>
                    <th className={th}>N° movimiento</th>
                    <th className={th}>Fecha</th>
                    <th className={th}>Tipo</th>
                    <th className={th}>Cliente</th>
                    <th className={th}>RUC / DNI</th>
                    <th className={`${th} text-right`}>Ítems</th>
                    <th className={`${th} text-right`}>Total</th>
                    <th className={th}>Realizado por</th>
                </tr>
            </thead>
            <tbody>
                {data.map((row) => (
                    <tr key={row.number}>
                        <td className={`${td} font-medium text-slate-900`}>{row.number}</td>
                        <td className={td}>{row.date}</td>
                        <td className={td}>{TYPE_LABELS[row.type] ?? row.type}</td>
                        <td className={td}>{row.customer}</td>
                        <td className={`${td} tabular-nums`}>{row.document || '—'}</td>
                        <td className={`${td} text-right tabular-nums`}>{row.items}</td>
                        <td className={`${td} text-right tabular-nums`}>{money(row.total)}</td>
                        <td className={td}>{row.user}</td>
                    </tr>
                ))}
            </tbody>
        </table>
    )

    return (
        <ReportWrapper
            title="Salidas"
            description="Salidas confirmadas en el período"
            filters={filterEl}
            preview={previewEl}
            pdfUrl={`/reports/sales/pdf?${query}`}
            excelUrl={`/reports/sales/excel?${query}`}
            hasData={data.length > 0}
            total={data.length}
            onPreview={handlePreview}
            loading={loading}
        />
    )
}
