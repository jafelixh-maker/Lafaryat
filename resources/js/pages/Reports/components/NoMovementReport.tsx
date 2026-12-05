import { useState } from 'react'
import { Field, Filters, Totals, controlClass, money, td, th, units } from './report-ui'
import { ReportWrapper } from './ReportWrapper'

interface NoMovementRow {
    name: string; category: string; laboratory: string
    current_stock: number; sale_price: number
    stock_value: number; last_movement: string
}

const DAYS_OPTIONS = ['15', '30', '60', '90']

export function NoMovementReport() {
    const [days, setDays] = useState('30')
    const [data, setData] = useState<NoMovementRow[]>([])
    const [loading, setLoading] = useState(false)

    async function handlePreview() {
        setLoading(true)

        try {
            const json = await (await fetch(`/reports/preview/no-movement?days=${days}`)).json()
            setData(json.data)
        } finally {
            setLoading(false)
        }
    }

    const filterEl = (
        <>
            <Filters>
                <Field label="Sin movimiento hace">
                    <select value={days} onChange={(e) => setDays(e.target.value)} className={controlClass}>
                        {DAYS_OPTIONS.map((d) => <option key={d} value={d}>{d} días o más</option>)}
                    </select>
                </Field>
            </Filters>
            {data.length > 0 && (
                <Totals items={[
                    { label: 'Productos', value: data.length },
                    { label: 'Unidades', value: units(data.reduce((s, r) => s + r.current_stock, 0)) },
                    { label: 'Valor a precio de venta', value: money(data.reduce((s, r) => s + r.stock_value, 0)) },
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
                    <th className={`${th} text-right`}>Stock</th>
                    <th className={`${th} text-right`}>P. venta</th>
                    <th className={`${th} text-right`}>Valor</th>
                    <th className={th}>Último movimiento</th>
                </tr>
            </thead>
            <tbody>
                {data.map((row, i) => (
                    <tr key={i}>
                        <td className={`${td} text-slate-900`}>{row.name}</td>
                        <td className={td}>{row.laboratory}</td>
                        <td className={`${td} text-right tabular-nums`}>{row.current_stock}</td>
                        <td className={`${td} text-right tabular-nums`}>{money(row.sale_price)}</td>
                        <td className={`${td} text-right tabular-nums`}>{money(row.stock_value)}</td>
                        <td className={td}>{row.last_movement || '—'}</td>
                    </tr>
                ))}
            </tbody>
        </table>
    )

    return (
        <ReportWrapper
            title="Sin rotación"
            description="Productos con stock que no tienen movimientos en el plazo elegido"
            filters={filterEl}
            preview={previewEl}
            pdfUrl={`/reports/no-movement/pdf?days=${days}`}
            excelUrl={`/reports/no-movement/excel?days=${days}`}
            hasData={data.length > 0}
            total={data.length}
            onPreview={handlePreview}
            loading={loading}
        />
    )
}
