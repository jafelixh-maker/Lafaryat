import { Head, Link, router } from '@inertiajs/react'
import { ArrowLeft, CopyPlus, X } from 'lucide-react'
import { useRef, useState } from 'react'
import { Field, Notice, Panel, cellInputClass, expiryTone, fieldClass, money, tdClass, thClass } from '@/components/doc-form'
import { ProductPicker } from '@/components/product-picker'
import type { PickerProduct, ProductPickerHandle } from '@/components/product-picker'
import { Button } from '@/components/ui/button'
import { todayLocal } from '@/lib/date'
import type { PageProps } from '@/types'

interface Props extends PageProps {
    canConfirm: boolean
}

interface Line {
    key: number
    product: PickerProduct
    lot: string
    expiration: string
    quantity: number
    cost: number
}

const DOCUMENTS = [
    { value: 'factura', label: 'Factura' },
    { value: 'guia', label: 'Guía de remisión' },
    { value: 'nota_credito', label: 'Nota de crédito' },
]

let nextKey = 1

export default function EntryCreate({ canConfirm }: Props) {
    const [doc, setDoc] = useState({ document_type: 'factura', invoice_number: '', entry_date: todayLocal(), notes: '' })
    const [lines, setLines] = useState<Line[]>([])
    const [errors, setErrors] = useState<Record<string, string>>({})
    const [processing, setProcessing] = useState(false)
    const picker = useRef<ProductPickerHandle>(null)
    const lotInputs = useRef<Record<number, HTMLInputElement | null>>({})

    function addProduct(product: PickerProduct) {
        setErrors({})
        const key = nextKey++
        setLines((prev) => [...prev, { key, product, lot: '', expiration: '', quantity: 1, cost: parseFloat(product.purchase_price) || 0 }])
        // Lo siguiente que se escribe es el lote
        setTimeout(() => lotInputs.current[key]?.focus(), 50)
    }

    const update = (key: number, patch: Partial<Line>) => setLines((prev) => prev.map((l) => (l.key === key ? { ...l, ...patch } : l)))

    /** El mismo producto llegó con otro lote */
    function duplicate(line: Line) {
        const key = nextKey++
        setLines((prev) => {
            const i = prev.findIndex((l) => l.key === line.key)

            return [...prev.slice(0, i + 1), { ...line, key, lot: '', expiration: '', quantity: 1 }, ...prev.slice(i + 1)]
        })
        setTimeout(() => lotInputs.current[key]?.focus(), 50)
    }

    const units = lines.reduce((s, l) => s + l.quantity, 0)
    const total = lines.reduce((s, l) => s + l.quantity * l.cost, 0)
    const labs = [...new Set(lines.map((l) => l.product.laboratory?.name).filter(Boolean))] as string[]

    const problems = [
        lines.length === 0 && 'Agrega al menos un producto.',
        ...lines.filter((l) => !l.lot.trim()).map((l) => `${l.product.name}: falta el número de lote.`),
        ...lines.filter((l) => !l.expiration).map((l) => `${l.product.name}: falta la fecha de vencimiento.`),
        ...lines.filter((l) => l.quantity <= 0).map((l) => `${l.product.name}: indica la cantidad.`),
    ].filter(Boolean) as string[]

    function submit() {
        if (problems.length) {
            setErrors({ form: problems[0] })

            return
        }

        setProcessing(true)
        router.post('/entries', {
            ...doc,
            // El ingreso suma al stock al registrarse; quien no puede aprobar lo deja pendiente
            auto_confirm: canConfirm,
            details: lines.map((l) => ({
                product_id: l.product.id,
                batch_id: null,
                batch_number: l.lot.trim().toUpperCase(),
                expiration_date: l.expiration,
                manufacturing_date: null,
                quantity: l.quantity,
                unit_price: l.cost,
            })),
        }, {
            onError: (errs) => setErrors(errs),
            onFinish: () => setProcessing(false),
        })
    }

    const serverError = Object.entries(errors).find(([k]) => k !== 'form')?.[1]

    return (
        <>
            <Head title="Registrar ingreso" />
            <div className="lafaryat-page">
                <div className="lafaryat-page-header">
                    <div className="flex items-center gap-3">
                        <Button variant="outline" size="icon" asChild>
                            <Link href="/entries" title="Volver"><ArrowLeft className="size-4" /></Link>
                        </Button>
                        <div>
                            <h1>Registrar ingreso</h1>
                            <p>Recepción de mercadería del proveedor. Cada producto entra con su lote y vencimiento.</p>
                        </div>
                    </div>
                </div>

                <Panel title="Documento del proveedor">
                    <div className="grid gap-3 p-4 md:grid-cols-[12rem_minmax(0,1fr)_10rem]">
                        <Field label="Tipo de documento">
                            <select value={doc.document_type} onChange={(e) => setDoc({ ...doc, document_type: e.target.value })} className={fieldClass}>
                                {DOCUMENTS.map((d) => <option key={d.value} value={d.value}>{d.label}</option>)}
                            </select>
                        </Field>
                        <Field label="Número">
                            <input
                                value={doc.invoice_number}
                                onChange={(e) => setDoc({ ...doc, invoice_number: e.target.value.toUpperCase() })}
                                placeholder="F001-00012345"
                                className={`${fieldClass} uppercase`}
                            />
                        </Field>
                        <Field label="Fecha de ingreso">
                            <input type="date" value={doc.entry_date} onChange={(e) => setDoc({ ...doc, entry_date: e.target.value })} className={fieldClass} />
                        </Field>
                        <Field label="Observaciones" className="md:col-span-3">
                            <input value={doc.notes} onChange={(e) => setDoc({ ...doc, notes: e.target.value })} placeholder="Opcional" className={fieldClass} />
                        </Field>
                    </div>
                </Panel>

                <Panel title="Productos recibidos" actions={<span className="text-xs text-slate-500">{lines.length} línea(s) · {units.toLocaleString('es-PE')} unidades</span>}>
                    <div className="p-4 pb-3">
                        <ProductPicker ref={picker} onPick={addProduct} autoFocus />
                    </div>
                    <div className="overflow-x-auto">
                        <table className="w-full min-w-[900px] text-sm">
                            <thead>
                                <tr>
                                    <th className={`${thClass} w-10 text-center`}>N°</th>
                                    <th className={`${thClass} w-20`}>Código</th>
                                    <th className={thClass}>Producto</th>
                                    <th className={`${thClass} w-40`}>N.º de lote</th>
                                    <th className={`${thClass} w-36`}>Vencimiento</th>
                                    <th className={`${thClass} w-24 text-right`}>Cantidad</th>
                                    <th className={`${thClass} w-24 text-right`}>Costo unit.</th>
                                    <th className={`${thClass} w-28 text-right`}>Importe</th>
                                    <th className={`${thClass} w-16`} />
                                </tr>
                            </thead>
                            <tbody>
                                {lines.length === 0 && (
                                    <tr>
                                        <td colSpan={9} className="px-4 py-8 text-center text-sm text-slate-500">
                                            Escanea o busca cada producto de la factura; luego escribe el lote y el vencimiento que trae la caja.
                                        </td>
                                    </tr>
                                )}
                                {lines.map((line, i) => {
                                    const existing = (line.product.active_batches ?? []).filter((b) => b.batch_number)
                                    const sameLot = existing.find((b) => b.batch_number.toUpperCase() === line.lot.trim().toUpperCase())
                                    const listId = `lotes-${line.key}`

                                    return (
                                        <tr key={line.key}>
                                            <td className={`${tdClass} text-center text-slate-500`}>{i + 1}</td>
                                            <td className={`${tdClass} font-mono text-xs text-slate-600`}>{line.product.sku}</td>
                                            <td className={tdClass}>
                                                <span className="block leading-snug text-slate-900 dark:text-white">{line.product.name}</span>
                                                <span className="block text-xs text-slate-500">{line.product.laboratory?.name} · stock actual {line.product.current_stock}</span>
                                            </td>
                                            <td className={tdClass}>
                                                <input
                                                    ref={(el) => {
                                                        lotInputs.current[line.key] = el
                                                    }}
                                                    list={listId}
                                                    value={line.lot}
                                                    onChange={(e) => {
                                                        const lot = e.target.value.toUpperCase()
                                                        const match = existing.find((b) => b.batch_number.toUpperCase() === lot.trim())
                                                        update(line.key, { lot, ...(match?.expiration_date && !line.expiration ? { expiration: match.expiration_date.slice(0, 10) } : {}) })
                                                    }}
                                                    placeholder="Lote"
                                                    className={`${cellInputClass} font-mono uppercase ${line.lot.trim() ? '' : 'border-amber-400'}`}
                                                />
                                                <datalist id={listId}>
                                                    {existing.map((b) => <option key={b.id} value={b.batch_number} />)}
                                                </datalist>
                                                {sameLot && <span className="mt-0.5 block text-xs text-slate-500">Ya existe: se suma a sus {sameLot.current_quantity} und.</span>}
                                            </td>
                                            <td className={tdClass}>
                                                <input
                                                    type="date"
                                                    value={line.expiration}
                                                    onChange={(e) => update(line.key, { expiration: e.target.value })}
                                                    className={`${cellInputClass} ${line.expiration ? expiryTone(line.expiration) : 'border-amber-400'}`}
                                                />
                                            </td>
                                            <td className={tdClass}>
                                                <input
                                                    type="number"
                                                    min={1}
                                                    value={line.quantity || ''}
                                                    onChange={(e) => update(line.key, { quantity: Math.max(0, parseInt(e.target.value) || 0) })}
                                                    className={`${cellInputClass} text-right font-semibold`}
                                                />
                                            </td>
                                            <td className={tdClass}>
                                                <input
                                                    type="number"
                                                    step="0.01"
                                                    min="0"
                                                    value={line.cost || ''}
                                                    placeholder="0.00"
                                                    onChange={(e) => update(line.key, { cost: parseFloat(e.target.value) || 0 })}
                                                    className={`${cellInputClass} text-right`}
                                                />
                                            </td>
                                            <td className={`${tdClass} text-right tabular-nums`}>{money(line.quantity * line.cost)}</td>
                                            <td className={`${tdClass} whitespace-nowrap text-center`}>
                                                <button type="button" onClick={() => duplicate(line)} className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-[#004f7d]" title="Mismo producto, otro lote">
                                                    <CopyPlus className="size-4" />
                                                </button>
                                                <button type="button" onClick={() => setLines((p) => p.filter((l) => l.key !== line.key))} className="rounded p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600" title="Quitar de la lista">
                                                    <X className="size-4" />
                                                </button>
                                            </td>
                                        </tr>
                                    )
                                })}
                            </tbody>
                            {lines.length > 0 && (
                                <tfoot>
                                    <tr className="font-semibold">
                                        <td colSpan={5} className="px-2 py-2 text-right text-slate-600">Total</td>
                                        <td className="px-2 py-2 text-right tabular-nums">{units.toLocaleString('es-PE')}</td>
                                        <td />
                                        <td className="px-2 py-2 text-right tabular-nums">{money(total)}</td>
                                        <td />
                                    </tr>
                                </tfoot>
                            )}
                        </table>
                    </div>
                </Panel>

                {labs.length > 1 && (
                    <Notice tone="warn">
                        Hay productos de {labs.length} laboratorios. El ingreso quedará a nombre de <b>{labs[labs.length - 1]}</b>; si son facturas distintas, regístralas por separado.
                    </Notice>
                )}
                {(errors.form || serverError) && <Notice>{errors.form ?? serverError}</Notice>}
                {!canConfirm && <Notice tone="info">El ingreso quedará pendiente hasta que un jefe de almacén lo apruebe.</Notice>}

                <div className="flex flex-wrap items-center justify-end gap-2">
                    <Button variant="outline" asChild>
                        <Link href="/entries">Cancelar</Link>
                    </Button>
                    <Button onClick={submit} disabled={processing} className="bg-[#004f7d] px-6 hover:bg-[#003d61]">
                        {processing ? 'Registrando…' : 'Registrar ingreso'}
                    </Button>
                </div>
            </div>
        </>
    )
}
