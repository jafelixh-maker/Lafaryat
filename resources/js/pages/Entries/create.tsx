import { Head, Link, router } from '@inertiajs/react'
import { AlertCircle, ArrowLeft, CalendarDays, CheckCircle2, Copy, FileText, PackageOpen, PackagePlus, Trash2 } from 'lucide-react'
import { useRef, useState } from 'react'
import { ProductPicker } from '@/components/product-picker'
import type { PickerProduct, ProductPickerHandle } from '@/components/product-picker'
import { QtyStepper, expiryInfo } from '@/components/qty-stepper'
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

const money = (n: number) => `S/ ${n.toLocaleString('es-PE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`

let nextKey = 1

export default function EntryCreate({ canConfirm }: Props) {
    const [doc, setDoc] = useState({ document_type: 'factura', invoice_number: '', entry_date: todayLocal(), notes: '' })
    const [lines, setLines] = useState<Line[]>([])
    const [confirmNow, setConfirmNow] = useState(canConfirm)
    const [errors, setErrors] = useState<Record<string, string>>({})
    const [processing, setProcessing] = useState(false)
    const picker = useRef<ProductPickerHandle>(null)
    const lotInputs = useRef<Record<number, HTMLInputElement | null>>({})

    function addProduct(product: PickerProduct) {
        setErrors({})
        const key = nextKey++
        setLines((prev) => [{ key, product, lot: '', expiration: '', quantity: 1, cost: parseFloat(product.purchase_price) || 0 }, ...prev])
        // Lo siguiente que se escribe es el lote
        setTimeout(() => lotInputs.current[key]?.focus(), 50)
    }

    const update = (key: number, patch: Partial<Line>) => setLines((prev) => prev.map((l) => (l.key === key ? { ...l, ...patch } : l)))

    function duplicate(line: Line) {
        const key = nextKey++
        setLines((prev) => {
            const i = prev.findIndex((l) => l.key === line.key)
            const copy = { ...line, key, lot: '', expiration: '', quantity: 1 }

            return [...prev.slice(0, i + 1), copy, ...prev.slice(i + 1)]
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
            auto_confirm: confirmNow,
            details: [...lines].reverse().map((l) => ({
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
                        <Button variant="outline" size="icon" className="rounded-xl" asChild>
                            <Link href="/entries"><ArrowLeft className="size-4" /></Link>
                        </Button>
                        <div>
                            <h1 className="flex items-center gap-2"><PackagePlus className="size-6 text-[#004f7d] dark:text-[#6cb8e6]" /> Registrar ingreso</h1>
                            <p>Recepción de mercadería del proveedor: cada producto entra con su lote y su fecha de vencimiento.</p>
                        </div>
                    </div>
                </div>

                <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_22rem]">
                    <div className="space-y-4">
                        <Step n={1} title="Documento del proveedor" done={!!doc.invoice_number}>
                            <div className="grid gap-3 md:grid-cols-[auto_minmax(0,1fr)_11rem]">
                                <div>
                                    <span className="mb-1 flex items-center gap-1.5 text-xs font-semibold text-slate-600 dark:text-slate-300"><FileText className="size-3.5" /> Tipo</span>
                                    <div className="flex rounded-xl border border-slate-200 p-1 dark:border-white/15">
                                        {DOCUMENTS.map((d) => (
                                            <button
                                                key={d.value}
                                                type="button"
                                                onClick={() => setDoc({ ...doc, document_type: d.value })}
                                                className={`rounded-lg px-3 py-1.5 text-sm font-semibold transition-colors ${doc.document_type === d.value ? 'bg-[#004f7d] text-white' : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-white/5'}`}
                                            >
                                                {d.label}
                                            </button>
                                        ))}
                                    </div>
                                </div>
                                <label className="block">
                                    <span className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">Número</span>
                                    <input
                                        value={doc.invoice_number}
                                        onChange={(e) => setDoc({ ...doc, invoice_number: e.target.value.toUpperCase() })}
                                        placeholder="F001-00012345"
                                        className="h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm font-semibold uppercase dark:border-white/15 dark:bg-[#0f1d29]"
                                    />
                                </label>
                                <label className="block">
                                    <span className="mb-1 flex items-center gap-1.5 text-xs font-semibold text-slate-600 dark:text-slate-300"><CalendarDays className="size-3.5" /> Fecha de ingreso</span>
                                    <input type="date" value={doc.entry_date} onChange={(e) => setDoc({ ...doc, entry_date: e.target.value })} className="h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm font-medium dark:border-white/15 dark:bg-[#0f1d29]" />
                                </label>
                            </div>
                        </Step>

                        <Step n={2} title="Productos recibidos" done={lines.length > 0 && problems.length === 0}>
                            <ProductPicker ref={picker} onPick={addProduct} />

                            {lines.length === 0 ? (
                                <div className="mt-4 flex flex-col items-center rounded-2xl border-2 border-dashed border-slate-200 py-10 text-center dark:border-white/10">
                                    <PackageOpen className="mb-2 size-10 text-slate-300" />
                                    <p className="text-sm font-semibold text-slate-600 dark:text-slate-300">Escanea o busca el primer producto de la factura</p>
                                    <p className="text-xs text-slate-400">Luego escribe el lote y la fecha de vencimiento que trae la caja.</p>
                                </div>
                            ) : (
                                <ul className="mt-4 space-y-2.5">
                                    {lines.map((line, i) => {
                                        const existing = (line.product.active_batches ?? []).filter((b) => b.batch_number)
                                        const sameLot = existing.find((b) => b.batch_number.toUpperCase() === line.lot.trim().toUpperCase())
                                        const exp = line.expiration ? expiryInfo(line.expiration) : null
                                        const incomplete = !line.lot.trim() || !line.expiration

                                        return (
                                            <li key={line.key} className={`rounded-2xl border bg-white p-3.5 dark:bg-[#0f1d29] ${incomplete ? 'border-amber-300 dark:border-amber-500/40' : 'border-slate-200 dark:border-white/10'}`}>
                                                <div className="flex flex-wrap items-start gap-3">
                                                    <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-[#004f7d] text-xs font-bold text-white">{lines.length - i}</span>
                                                    <div className="min-w-0 flex-1">
                                                        <p className="text-[15px] font-semibold leading-snug text-slate-900 dark:text-white">{line.product.name}</p>
                                                        <p className="text-xs text-slate-500 dark:text-slate-400">
                                                            {[line.product.sku && `Cód. ${line.product.sku}`, line.product.laboratory?.name, `stock actual ${line.product.current_stock}`].filter(Boolean).join(' · ')}
                                                        </p>
                                                    </div>
                                                    <button type="button" onClick={() => duplicate(line)} className="rounded-lg px-2 py-1.5 text-xs font-semibold text-[#004f7d] hover:bg-[#004f7d]/8 dark:text-[#6cb8e6]" title="El mismo producto con otro lote">
                                                        <Copy className="mr-1 inline size-3.5" />Otro lote
                                                    </button>
                                                    <button type="button" onClick={() => setLines((p) => p.filter((l) => l.key !== line.key))} className="rounded-lg p-2 text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-500/10" title="Quitar">
                                                        <Trash2 className="size-4" />
                                                    </button>
                                                </div>

                                                <div className="mt-3 grid gap-3 pl-10 sm:grid-cols-2 xl:grid-cols-[minmax(0,1fr)_10.5rem_auto_7rem]">
                                                    <label className="block">
                                                        <span className="mb-1 block text-[11px] font-semibold text-slate-500">N.º de lote</span>
                                                        <input
                                                            ref={(el) => {
                                                                lotInputs.current[line.key] = el
                                                            }}
                                                            value={line.lot}
                                                            onChange={(e) => {
                                                                const lot = e.target.value.toUpperCase()
                                                                const match = existing.find((b) => b.batch_number.toUpperCase() === lot.trim())
                                                                update(line.key, { lot, ...(match?.expiration_date && !line.expiration ? { expiration: match.expiration_date.slice(0, 10) } : {}) })
                                                            }}
                                                            placeholder="Ej. 2081846"
                                                            className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 font-mono text-sm font-semibold uppercase dark:border-white/15 dark:bg-[#0f1d29]"
                                                        />
                                                    </label>
                                                    <label className="block">
                                                        <span className="mb-1 block text-[11px] font-semibold text-slate-500">Vencimiento</span>
                                                        <input type="date" value={line.expiration} onChange={(e) => update(line.key, { expiration: e.target.value })} className="h-10 w-full rounded-lg border border-slate-200 bg-white px-2 text-sm dark:border-white/15 dark:bg-[#0f1d29]" />
                                                    </label>
                                                    <div>
                                                        <span className="mb-1 block text-[11px] font-semibold text-slate-500">Cantidad</span>
                                                        <QtyStepper value={line.quantity} onChange={(v) => update(line.key, { quantity: v })} />
                                                    </div>
                                                    <label className="block">
                                                        <span className="mb-1 block text-[11px] font-semibold text-slate-500">Costo unit.</span>
                                                        <input
                                                            type="number"
                                                            step="0.01"
                                                            min="0"
                                                            value={line.cost || ''}
                                                            placeholder="0.00"
                                                            onChange={(e) => update(line.key, { cost: parseFloat(e.target.value) || 0 })}
                                                            className="h-10 w-full rounded-lg border border-slate-200 bg-white px-2 text-right text-sm font-semibold tabular-nums dark:border-white/15 dark:bg-[#0f1d29]"
                                                        />
                                                    </label>
                                                </div>

                                                <div className="mt-2 flex flex-wrap items-center gap-1.5 pl-10 text-xs">
                                                    {exp && <span className={`rounded-md px-2 py-0.5 font-medium ${exp.tone}`}>{exp.label}</span>}
                                                    {sameLot && <span className="rounded-md bg-sky-100 px-2 py-0.5 font-medium text-sky-800 dark:bg-sky-500/15 dark:text-sky-300">Lote ya registrado: se suma a sus {sameLot.current_quantity} und.</span>}
                                                    {!line.lot && existing.length > 0 && (
                                                        <>
                                                            <span className="text-slate-400">Lotes en almacén:</span>
                                                            {existing.slice(0, 4).map((b) => (
                                                                <button
                                                                    key={b.id}
                                                                    type="button"
                                                                    onClick={() => update(line.key, { lot: b.batch_number.toUpperCase(), expiration: b.expiration_date?.slice(0, 10) ?? line.expiration })}
                                                                    className="rounded-md border border-slate-200 px-2 py-0.5 font-mono font-medium text-slate-600 hover:border-[#004f7d] hover:text-[#004f7d] dark:border-white/15 dark:text-slate-300"
                                                                >
                                                                    {b.batch_number}
                                                                </button>
                                                            ))}
                                                        </>
                                                    )}
                                                </div>
                                            </li>
                                        )
                                    })}
                                </ul>
                            )}
                        </Step>
                    </div>

                    <aside className="space-y-3 lg:sticky lg:top-4">
                        <div className="overflow-hidden rounded-2xl bg-gradient-to-br from-[#004f7d] to-[#00304d] text-white shadow-lg">
                            <div className="border-b border-white/10 px-5 py-4">
                                <p className="text-xs font-bold uppercase tracking-wider text-[#b5e48c]">Resumen del ingreso</p>
                                <p className="mt-1 text-base font-semibold">
                                    {DOCUMENTS.find((d) => d.value === doc.document_type)?.label} {doc.invoice_number || '—'}
                                </p>
                                <p className="text-xs text-white/60">{labs.length ? labs.join(', ') : 'El laboratorio se toma de los productos'}</p>
                            </div>
                            <dl className="grid grid-cols-2 gap-y-2 px-5 py-4 text-sm">
                                <dt className="text-white/60">Productos</dt><dd className="text-right font-semibold">{lines.length}</dd>
                                <dt className="text-white/60">Unidades</dt><dd className="text-right font-semibold">{units.toLocaleString('es-PE')}</dd>
                                <dt className="self-end text-white/60">Costo total</dt><dd className="text-right text-2xl font-extrabold tabular-nums">{money(total)}</dd>
                            </dl>
                        </div>

                        <div className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4 dark:border-white/10 dark:bg-[#13222f]">
                            {labs.length > 1 && (
                                <p className="rounded-xl bg-amber-50 p-3 text-xs text-amber-900 dark:bg-amber-500/10 dark:text-amber-200">
                                    Hay productos de {labs.length} laboratorios. El ingreso quedará a nombre de <b>{labs[labs.length - 1]}</b>; si son facturas distintas, regístralas por separado.
                                </p>
                            )}

                            <textarea
                                value={doc.notes}
                                onChange={(e) => setDoc({ ...doc, notes: e.target.value })}
                                rows={2}
                                placeholder="Observaciones (opcional)"
                                className="w-full resize-none rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm dark:border-white/15 dark:bg-[#0f1d29]"
                            />

                            {canConfirm && (
                                <label className="flex cursor-pointer items-start gap-2.5 rounded-xl bg-slate-50 p-3 text-sm dark:bg-white/5">
                                    <input type="checkbox" checked={confirmNow} onChange={(e) => setConfirmNow(e.target.checked)} className="mt-0.5 size-4 accent-[#004f7d]" />
                                    <span>
                                        <span className="font-semibold text-slate-800 dark:text-slate-100">Sumar al stock ahora</span>
                                        <span className="block text-xs text-slate-500 dark:text-slate-400">Desmárcalo para guardarlo como borrador y revisarlo antes.</span>
                                    </span>
                                </label>
                            )}

                            {(errors.form || serverError) && (
                                <p className="flex items-start gap-2 rounded-xl bg-rose-50 p-3 text-sm font-medium text-rose-700 dark:bg-rose-500/10 dark:text-rose-300">
                                    <AlertCircle className="mt-0.5 size-4 shrink-0" /> {errors.form ?? serverError}
                                </p>
                            )}

                            <Button onClick={submit} disabled={processing} className="h-12 w-full rounded-xl bg-[#7cc242] text-base font-bold text-[#0b2b17] hover:bg-[#6aae35]">
                                <CheckCircle2 className="mr-2 size-5" />
                                {processing ? 'Registrando…' : confirmNow ? 'Registrar ingreso' : 'Guardar borrador'}
                            </Button>
                            {problems.length > 0 && !errors.form && <p className="text-center text-xs text-slate-400">{problems[0]}</p>}
                        </div>
                    </aside>
                </div>
            </div>
        </>
    )
}

function Step({ n, title, done, children }: { n: number; title: string; done: boolean; children: React.ReactNode }) {
    return (
        <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm md:p-5 dark:border-white/10 dark:bg-[#13222f]">
            <h2 className="mb-3 flex items-center gap-2.5 text-base font-bold text-slate-900 dark:text-white">
                <span className={`flex size-7 items-center justify-center rounded-full text-sm ${done ? 'bg-[#7cc242] text-[#0b2b17]' : 'bg-[#004f7d] text-white'}`}>
                    {done ? '✓' : n}
                </span>
                {title}
            </h2>
            {children}
        </section>
    )
}
