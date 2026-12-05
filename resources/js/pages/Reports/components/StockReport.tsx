import { useState } from 'react'
import type { SelectOption } from '@/types'
import { Field, Filters, Totals, controlClass, td, th, units } from './report-ui'
import { ReportWrapper } from './ReportWrapper'

interface Props {
    categories: SelectOption[]
    laboratories: SelectOption[]
}

interface StockRow {
    name: string; category: string; laboratory: string; laboratory_id: number | null
    sku: string; current_stock: number; min_stock: number; status: string
}

interface LabRow {
    laboratory_id: number | null; laboratory: string
    products: number; with_stock: number; low: number; out: number; units: number
}

interface Summary { total: number; units: number; low_stock: number; out: number; normal: number }

type Filter = { view: 'product' | 'laboratory'; category_id: string; laboratory_id: string; status: string }

const STATUS_TONE: Record<string, string> = {
    'Sin stock': 'text-rose-700 font-semibold',
    'Stock bajo': 'text-amber-700 font-semibold',
    Normal: 'text-slate-600',
}

/** Stock actual de todos los productos, o resumido por laboratorio */
export function StockReport({ categories, laboratories }: Props) {
    const [filters, setFilters] = useState<Filter>({ view: 'product', category_id: '', laboratory_id: '', status: '' })
    const [data, setData] = useState<StockRow[]>([])
    const [byLab, setByLab] = useState<LabRow[]>([])
    const [summary, setSummary] = useState<Summary | null>(null)
    const [loading, setLoading] = useState(false)

    const queryOf = (f: Filter) => {
        const p = new URLSearchParams()
        Object.entries({ category_id: f.category_id, laboratory_id: f.laboratory_id, status: f.status }).forEach(([k, v]) => v && p.set(k, v))

        if (f.view === 'laboratory') {
            p.set('group', 'laboratory')
        }

        return p.toString()
    }

    async function handlePreview(f: Filter = filters) {
        setLoading(true)

        try {
            const json = await (await fetch(`/reports/preview/stock?${queryOf(f)}`)).json()
            setData(json.data)
            setByLab(json.by_laboratory ?? [])
            setSummary(json.summary)
        } finally {
            setLoading(false)
        }
    }

    /** Desde el resumen por laboratorio, abre el detalle de sus productos */
    function openLab(id: number | null) {
        if (!id) {
            return
        }

        const next: Filter = { ...filters, view: 'product', laboratory_id: String(id) }
        setFilters(next)
        handlePreview(next)
    }

    function changeView(view: Filter['view']) {
        const next = { ...filters, view }
        setFilters(next)
        handlePreview(next)
    }

    const set = (patch: Partial<Filter>) => setFilters({ ...filters, ...patch })
    const byLaboratory = filters.view === 'laboratory'
    const rows = byLaboratory ? byLab.length : data.length

    const filterEl = (
        <>
            <Filters>
                <Field label="Ver">
                    <select value={filters.view} onChange={(e) => changeView(e.target.value as Filter['view'])} className={controlClass}>
                        <option value="product">Por producto</option>
                        <option value="laboratory">Por laboratorio</option>
                    </select>
                </Field>
                <Field label="Laboratorio" className="min-w-72">
                    <select value={filters.laboratory_id} onChange={(e) => set({ laboratory_id: e.target.value })} className={controlClass}>
                        <option value="">Todos</option>
                        {laboratories.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}
                    </select>
                </Field>
                <Field label="Categoría">
                    <select value={filters.category_id} onChange={(e) => set({ category_id: e.target.value })} className={controlClass}>
                        <option value="">Todas</option>
                        {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                    </select>
                </Field>
                <Field label="Estado">
                    <select value={filters.status} onChange={(e) => set({ status: e.target.value })} className={controlClass}>
                        <option value="">Todos</option>
                        <option value="normal">Normal</option>
                        <option value="low_stock">Stock bajo</option>
                        <option value="out_of_stock">Sin stock</option>
                    </select>
                </Field>
            </Filters>
            {summary && (
                <Totals items={[
                    { label: 'Productos', value: summary.total },
                    { label: 'Unidades en almacén', value: units(summary.units) },
                    { label: 'Stock bajo', value: summary.low_stock },
                    { label: 'Sin stock', value: summary.out },
                ]} />
            )}
        </>
    )

    const productTable = (
        <table className="w-full min-w-[900px]">
            <thead>
                <tr>
                    <th className={th}>Código</th>
                    <th className={th}>Producto</th>
                    <th className={th}>Laboratorio</th>
                    <th className={th}>Categoría</th>
                    <th className={`${th} text-right`}>Stock</th>
                    <th className={`${th} text-right`}>Mínimo</th>
                    <th className={th}>Estado</th>
                </tr>
            </thead>
            <tbody>
                {data.map((row, i) => (
                    <tr key={i}>
                        <td className={`${td} tabular-nums`}>{row.sku}</td>
                        <td className={`${td} text-slate-900`}>{row.name}</td>
                        <td className={td}>{row.laboratory}</td>
                        <td className={td}>{row.category}</td>
                        <td className={`${td} text-right font-semibold tabular-nums text-slate-900`}>{row.current_stock}</td>
                        <td className={`${td} text-right tabular-nums`}>{row.min_stock}</td>
                        <td className={`${td} ${STATUS_TONE[row.status] ?? ''}`}>{row.status}</td>
                    </tr>
                ))}
            </tbody>
        </table>
    )

    const labTable = (
        <table className="w-full min-w-[760px]">
            <thead>
                <tr>
                    <th className={th}>Laboratorio</th>
                    <th className={`${th} text-right`}>Productos</th>
                    <th className={`${th} text-right`}>Con stock</th>
                    <th className={`${th} text-right`}>Stock bajo</th>
                    <th className={`${th} text-right`}>Sin stock</th>
                    <th className={`${th} text-right`}>Unidades</th>
                </tr>
            </thead>
            <tbody>
                {byLab.map((row) => (
                    <tr key={row.laboratory} onClick={() => openLab(row.laboratory_id)} className="cursor-pointer hover:bg-slate-50 dark:hover:bg-white/5" title="Ver sus productos">
                        <td className={`${td} text-slate-900`}>{row.laboratory}</td>
                        <td className={`${td} text-right tabular-nums`}>{row.products}</td>
                        <td className={`${td} text-right tabular-nums`}>{row.with_stock}</td>
                        <td className={`${td} text-right tabular-nums ${row.low ? 'text-amber-700' : ''}`}>{row.low}</td>
                        <td className={`${td} text-right tabular-nums ${row.out ? 'text-rose-700' : ''}`}>{row.out}</td>
                        <td className={`${td} text-right font-semibold tabular-nums text-slate-900`}>{units(row.units)}</td>
                    </tr>
                ))}
            </tbody>
        </table>
    )

    const query = queryOf(filters)

    return (
        <ReportWrapper
            title="Stock"
            description="Stock actual de los productos"
            filters={filterEl}
            preview={byLaboratory ? labTable : productTable}
            pdfUrl={`/reports/stock/pdf?${query}`}
            excelUrl={`/reports/stock/excel?${query}`}
            hasData={rows > 0}
            total={rows}
            onPreview={() => handlePreview()}
            loading={loading}
        />
    )
}
