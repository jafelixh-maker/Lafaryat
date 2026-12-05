import { useState } from 'react'
import type { SelectOption } from '@/types'
import { Field, Filters, controlClass, td, th, todayIso } from './report-ui'
import { ReportWrapper } from './ReportWrapper'

interface Props {
    products: SelectOption[]
}

interface KardexRow {
    date: string; type: string; product: string; batch: string
    reference: string; quantity: number; stock_before: number
    stock_after: number; user: string
}

const TYPE_LABELS: Record<string, string> = {
    entry: 'Ingreso',
    exit: 'Salida',
    transfer: 'Transferencia',
    loss: 'Merma',
    expired: 'Baja por vencimiento',
    adjustment: 'Ajuste',
}

export function KardexReport({ products }: Props) {
    const today = todayIso()
    const [filters, setFilters] = useState({ product_id: '', type: '', date_from: today, date_to: today })
    const [data, setData] = useState<KardexRow[]>([])
    const [loading, setLoading] = useState(false)

    const query = new URLSearchParams(Object.entries(filters).filter(([, v]) => v)).toString()

    async function handlePreview() {
        setLoading(true)

        try {
            const json = await (await fetch(`/reports/preview/kardex?${query}`)).json()
            setData(json.data)
        } finally {
            setLoading(false)
        }
    }

    const filterEl = (
        <Filters>
            <Field label="Producto" className="min-w-72 flex-1">
                <select value={filters.product_id} onChange={(e) => setFilters({ ...filters, product_id: e.target.value })} className={controlClass}>
                    <option value="">Todos</option>
                    {products.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
                </select>
            </Field>
            <Field label="Tipo de movimiento">
                <select value={filters.type} onChange={(e) => setFilters({ ...filters, type: e.target.value })} className={controlClass}>
                    <option value="">Todos</option>
                    {Object.entries(TYPE_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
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
        <table className="w-full min-w-[1000px]">
            <thead>
                <tr>
                    <th className={th}>Fecha</th>
                    <th className={th}>Tipo</th>
                    <th className={th}>Producto</th>
                    <th className={th}>Lote</th>
                    <th className={th}>N° movimiento</th>
                    <th className={`${th} text-right`}>Cantidad</th>
                    <th className={`${th} text-right`}>Stock anterior</th>
                    <th className={`${th} text-right`}>Stock final</th>
                    <th className={th}>Realizado por</th>
                </tr>
            </thead>
            <tbody>
                {data.map((row, i) => (
                    <tr key={i}>
                        <td className={`${td} whitespace-nowrap`}>{row.date}</td>
                        <td className={td}>{TYPE_LABELS[row.type] ?? row.type}</td>
                        <td className={`${td} text-slate-900`}>{row.product}</td>
                        <td className={td}>{row.batch || '—'}</td>
                        <td className={td}>{row.reference}</td>
                        <td className={`${td} text-right font-semibold tabular-nums ${row.quantity > 0 ? 'text-emerald-700' : 'text-rose-700'}`}>
                            {row.quantity > 0 ? `+${row.quantity}` : row.quantity}
                        </td>
                        <td className={`${td} text-right tabular-nums`}>{row.stock_before}</td>
                        <td className={`${td} text-right tabular-nums`}>{row.stock_after}</td>
                        <td className={td}>{row.user}</td>
                    </tr>
                ))}
            </tbody>
        </table>
    )

    return (
        <ReportWrapper
            title="Kardex"
            description="Movimientos de stock por producto"
            filters={filterEl}
            preview={previewEl}
            pdfUrl={`/reports/kardex/pdf?${query}`}
            excelUrl={`/reports/kardex/excel?${query}`}
            hasData={data.length > 0}
            total={data.length}
            onPreview={handlePreview}
            loading={loading}
        />
    )
}
