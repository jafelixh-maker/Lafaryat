import { useState } from 'react'
import { Field, Filters, Totals, controlClass, td, th, units } from './report-ui'
import { ReportWrapper } from './ReportWrapper'

interface ExpiringRow {
    product: string; category: string; laboratory: string
    batch_number: string; expiration_date: string
    days_left: number; quantity: number
}

const DAYS_OPTIONS = ['7', '15', '30', '60', '90']

export function ExpiringReport() {
    const [days, setDays] = useState('90')
    const [data, setData] = useState<ExpiringRow[]>([])
    const [loading, setLoading] = useState(false)

    async function handlePreview() {
        setLoading(true)

        try {
            const json = await (await fetch(`/reports/preview/expiring?days=${days}`)).json()
            setData(json.data)
        } finally {
            setLoading(false)
        }
    }

    const filterEl = (
        <>
            <Filters>
                <Field label="Vencen en los próximos">
                    <select value={days} onChange={(e) => setDays(e.target.value)} className={controlClass}>
                        {DAYS_OPTIONS.map((d) => <option key={d} value={d}>{d} días</option>)}
                    </select>
                </Field>
            </Filters>
            {data.length > 0 && (
                <Totals items={[
                    { label: 'Lotes', value: data.length },
                    { label: 'Unidades', value: units(data.reduce((s, r) => s + r.quantity, 0)) },
                ]} />
            )}
        </>
    )

    const previewEl = (
        <table className="w-full min-w-[860px]">
            <thead>
                <tr>
                    <th className={th}>Producto</th>
                    <th className={th}>Laboratorio</th>
                    <th className={th}>Lote</th>
                    <th className={th}>Vence</th>
                    <th className={`${th} text-right`}>Días</th>
                    <th className={`${th} text-right`}>Cantidad</th>
                </tr>
            </thead>
            <tbody>
                {data.map((row, i) => (
                    <tr key={i}>
                        <td className={`${td} text-slate-900`}>{row.product}</td>
                        <td className={td}>{row.laboratory}</td>
                        <td className={td}>{row.batch_number}</td>
                        <td className={td}>{row.expiration_date}</td>
                        <td className={`${td} text-right tabular-nums ${row.days_left <= 30 ? 'font-semibold text-rose-700' : 'text-amber-700'}`}>{row.days_left}</td>
                        <td className={`${td} text-right tabular-nums`}>{row.quantity}</td>
                    </tr>
                ))}
            </tbody>
        </table>
    )

    return (
        <ReportWrapper
            title="Lotes por vencer"
            description="Lotes activos que vencen en el plazo elegido"
            filters={filterEl}
            preview={previewEl}
            pdfUrl={`/reports/expiring/pdf?days=${days}`}
            excelUrl={`/reports/expiring/excel?days=${days}`}
            hasData={data.length > 0}
            total={data.length}
            onPreview={handlePreview}
            loading={loading}
        />
    )
}
