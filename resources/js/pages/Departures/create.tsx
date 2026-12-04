import { Head, Link, router } from '@inertiajs/react'
import { AlertCircle, ArrowLeft, Building2, CalendarDays, CheckCircle2, ClipboardList, MapPin, PackageOpen, Search, Trash2, Truck, X } from 'lucide-react'
import { useMemo, useRef, useState } from 'react'
import { ProductPicker } from '@/components/product-picker'
import type { PickerProduct, ProductPickerHandle } from '@/components/product-picker'
import { QtyStepper, expiryInfo } from '@/components/qty-stepper'
import { Button } from '@/components/ui/button'
import { todayLocal } from '@/lib/date'
import type { Batch, PageProps } from '@/types'

export interface ClientOption {
    id: number
    name: string
    document: string | null
    province: string | null
}

interface Props extends PageProps {
    clients: ClientOption[]
    pendingOrders: number
    canConfirm: boolean
}

interface Line {
    product: PickerProduct
    lots: Batch[]
    /** 'auto' = primero el lote que vence antes (FEFO) */
    lot: 'auto' | number
    quantity: number
    price: number
}

const money = (n: number) => `S/ ${n.toLocaleString('es-PE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
const normalize = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()

function sortFefo(lots: Batch[]): Batch[] {
    return [...lots]
        .filter((b) => b.current_quantity > 0)
        .sort((a, b) => (a.expiration_date ?? '9999').localeCompare(b.expiration_date ?? '9999'))
}

function available(line: Line): number {
    if (line.lot === 'auto') {
        return line.lots.reduce((s, b) => s + b.current_quantity, 0)
    }

    return line.lots.find((b) => b.id === line.lot)?.current_quantity ?? 0
}

/** Reparte la cantidad entre los lotes: primero el que vence antes */
function allocate(line: Line): { batch: Batch; quantity: number }[] {
    const lots = line.lot === 'auto' ? line.lots : line.lots.filter((b) => b.id === line.lot)
    const out: { batch: Batch; quantity: number }[] = []
    let left = line.quantity

    for (const batch of lots) {
        if (left <= 0) {
            break
        }

        const take = Math.min(left, batch.current_quantity)
        out.push({ batch, quantity: take })
        left -= take
    }

    return out
}

export default function DepartureCreate({ clients, pendingOrders, canConfirm }: Props) {
    const [clientId, setClientId] = useState<number | null>(null)
    const [date, setDate] = useState(todayLocal())
    const [notes, setNotes] = useState('')
    const [lines, setLines] = useState<Line[]>([])
    const [confirmNow, setConfirmNow] = useState(canConfirm)
    const [errors, setErrors] = useState<Record<string, string>>({})
    const [processing, setProcessing] = useState(false)
    const picker = useRef<ProductPickerHandle>(null)

    const client = clients.find((c) => c.id === clientId) ?? null

    function addProduct(product: PickerProduct) {
        setErrors({})
        setLines((prev) => {
            const i = prev.findIndex((l) => l.product.id === product.id)

            if (i >= 0) {
                return prev.map((l, idx) => (idx === i ? { ...l, quantity: Math.min(l.quantity + 1, available(l)) } : l))
            }

            return [
                { product, lots: sortFefo(product.active_batches ?? []), lot: 'auto', quantity: 1, price: parseFloat(product.sale_price) || 0 },
                ...prev,
            ]
        })
    }

    const update = (i: number, patch: Partial<Line>) => setLines((prev) => prev.map((l, idx) => (idx === i ? { ...l, ...patch } : l)))

    const units = lines.reduce((s, l) => s + l.quantity, 0)
    const total = lines.reduce((s, l) => s + l.quantity * l.price, 0)

    const problems = [
        !client && 'Elige el cliente que recibe los productos.',
        lines.length === 0 && 'Agrega al menos un producto.',
        ...lines.filter((l) => l.quantity > available(l)).map((l) => `${l.product.name}: solo hay ${available(l)} unidades.`),
        ...lines.filter((l) => l.quantity <= 0).map((l) => `${l.product.name}: indica la cantidad.`),
    ].filter(Boolean) as string[]

    function submit() {
        if (problems.length) {
            setErrors({ form: problems[0] })

            return
        }

        setProcessing(true)
        router.post('/departures', {
            client_id: clientId,
            departure_date: date,
            notes,
            auto_confirm: confirmNow,
            details: lines.flatMap((l) => allocate(l).map((a) => ({
                product_id: l.product.id,
                batch_id: a.batch.id,
                quantity: a.quantity,
                unit_price: l.price,
            }))),
        }, {
            onError: (errs) => setErrors(errs),
            onFinish: () => setProcessing(false),
        })
    }

    const serverError = Object.entries(errors).find(([k]) => k !== 'form')?.[1]

    return (
        <>
            <Head title="Registrar salida" />
            <div className="lafaryat-page">
                <div className="lafaryat-page-header">
                    <div className="flex items-center gap-3">
                        <Button variant="outline" size="icon" className="rounded-xl" asChild>
                            <Link href="/departures"><ArrowLeft className="size-4" /></Link>
                        </Button>
                        <div>
                            <h1 className="flex items-center gap-2"><Truck className="size-6 text-[#004f7d] dark:text-[#6cb8e6]" /> Registrar salida</h1>
                            <p>Despacho de productos del almacén a un cliente. El stock se descuenta del lote que vence primero.</p>
                        </div>
                    </div>
                </div>

                {pendingOrders > 0 && (
                    <Link href="/departures/orders" className="flex items-center gap-3 rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-amber-900 transition-colors hover:bg-amber-100 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-200">
                        <ClipboardList className="size-5 shrink-0" />
                        <span className="flex-1 text-sm font-medium">
                            Hay <b>{pendingOrders}</b> pedido{pendingOrders === 1 ? '' : 's'} de representantes por atender. Al confirmarlos se genera la salida sola.
                        </span>
                        <span className="text-sm font-bold underline-offset-2 hover:underline">Atender pedidos →</span>
                    </Link>
                )}

                <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_22rem]">
                    <div className="space-y-4">
                        {/* 1. Cliente */}
                        <Step n={1} title="¿A quién se despacha?" done={!!client}>
                            <div className="grid gap-3 md:grid-cols-[minmax(0,1fr)_11rem]">
                                <ClientPicker clients={clients} selected={client} onSelect={(c) => {
                                    setClientId(c?.id ?? null)
                                    setErrors({})

                                    if (c) {
                                        setTimeout(() => picker.current?.focus(), 50)
                                    }
                                }} />
                                <label className="block">
                                    <span className="mb-1 flex items-center gap-1.5 text-xs font-semibold text-slate-600 dark:text-slate-300"><CalendarDays className="size-3.5" /> Fecha de salida</span>
                                    <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className="h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm font-medium dark:border-white/15 dark:bg-[#0f1d29]" />
                                </label>
                            </div>
                        </Step>

                        {/* 2. Productos */}
                        <Step n={2} title="¿Qué productos salen?" done={lines.length > 0}>
                            <ProductPicker ref={picker} onPick={addProduct} requireStock />

                            {lines.length === 0 ? (
                                <div className="mt-4 flex flex-col items-center rounded-2xl border-2 border-dashed border-slate-200 py-10 text-center dark:border-white/10">
                                    <PackageOpen className="mb-2 size-10 text-slate-300" />
                                    <p className="text-sm font-semibold text-slate-600 dark:text-slate-300">Escanea o busca el primer producto</p>
                                    <p className="text-xs text-slate-400">Con lector de barras: apunta y dispara, se agrega solo. Si lo vuelves a escanear suma una unidad.</p>
                                </div>
                            ) : (
                                <ul className="mt-4 space-y-2.5">
                                    {lines.map((line, i) => {
                                        const max = available(line)
                                        const over = line.quantity > max

                                        return (
                                            <li key={line.product.id} className={`rounded-2xl border bg-white p-3.5 dark:bg-[#0f1d29] ${over ? 'border-rose-300 dark:border-rose-500/40' : 'border-slate-200 dark:border-white/10'}`}>
                                                <div className="flex flex-wrap items-start gap-3">
                                                    <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-[#004f7d] text-xs font-bold text-white">{lines.length - i}</span>
                                                    <div className="min-w-0 flex-1">
                                                        <p className="text-[15px] font-semibold leading-snug text-slate-900 dark:text-white">{line.product.name}</p>
                                                        <p className="text-xs text-slate-500 dark:text-slate-400">
                                                            {[line.product.sku && `Cód. ${line.product.sku}`, line.product.laboratory?.name].filter(Boolean).join(' · ')}
                                                        </p>
                                                    </div>
                                                    <div className="flex items-center gap-3">
                                                        <div className="text-center">
                                                            <QtyStepper value={line.quantity} max={max} onChange={(v) => update(i, { quantity: v })} />
                                                            <p className={`mt-0.5 text-[11px] ${over ? 'font-semibold text-rose-600' : 'text-slate-400'}`}>de {max.toLocaleString('es-PE')} disponibles</p>
                                                        </div>
                                                        <label className="text-right">
                                                            <span className="block text-[11px] text-slate-400">Precio unit.</span>
                                                            <input
                                                                type="number"
                                                                step="0.01"
                                                                min="0"
                                                                value={line.price || ''}
                                                                placeholder="0.00"
                                                                onChange={(e) => update(i, { price: parseFloat(e.target.value) || 0 })}
                                                                className="h-9 w-24 rounded-lg border border-slate-200 bg-white px-2 text-right text-sm font-semibold tabular-nums dark:border-white/15 dark:bg-[#0f1d29]"
                                                            />
                                                        </label>
                                                        <div className="w-24 text-right">
                                                            <span className="block text-[11px] text-slate-400">Subtotal</span>
                                                            <span className="text-sm font-bold tabular-nums text-slate-900 dark:text-white">{money(line.quantity * line.price)}</span>
                                                        </div>
                                                        <button type="button" onClick={() => setLines((p) => p.filter((_, idx) => idx !== i))} className="rounded-lg p-2 text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-500/10" title="Quitar">
                                                            <Trash2 className="size-4" />
                                                        </button>
                                                    </div>
                                                </div>

                                                {/* Lotes de los que sale */}
                                                <div className="mt-2.5 flex flex-wrap items-center gap-1.5 border-t border-slate-100 pt-2.5 pl-10 dark:border-white/5">
                                                    <select
                                                        value={line.lot}
                                                        onChange={(e) => update(i, { lot: e.target.value === 'auto' ? 'auto' : Number(e.target.value) })}
                                                        className="h-8 rounded-lg border border-slate-200 bg-white px-2 text-xs font-medium dark:border-white/15 dark:bg-[#0f1d29]"
                                                    >
                                                        <option value="auto">Lote automático (vence primero)</option>
                                                        {line.lots.map((b) => (
                                                            <option key={b.id} value={b.id}>Lote {b.batch_number} · {b.current_quantity} und.</option>
                                                        ))}
                                                    </select>
                                                    {allocate(line).map(({ batch, quantity }) => {
                                                        const exp = expiryInfo(batch.expiration_date)

                                                        return (
                                                            <span key={batch.id} className={`rounded-md px-2 py-1 text-xs font-medium ${exp.tone}`}>
                                                                <b>{quantity}</b> del lote <b>{batch.batch_number}</b> · {exp.label}
                                                            </span>
                                                        )
                                                    })}
                                                </div>
                                            </li>
                                        )
                                    })}
                                </ul>
                            )}
                        </Step>
                    </div>

                    {/* Resumen */}
                    <aside className="space-y-3 lg:sticky lg:top-4">
                        <div className="overflow-hidden rounded-2xl bg-gradient-to-br from-[#004f7d] to-[#00304d] text-white shadow-lg">
                            <div className="border-b border-white/10 px-5 py-4">
                                <p className="text-xs font-bold uppercase tracking-wider text-[#b5e48c]">Guía de salida</p>
                                <p className="mt-1 text-base font-semibold leading-snug">{client?.name ?? 'Cliente sin elegir'}</p>
                                {client && <p className="text-xs text-white/60">{[client.document, client.province].filter(Boolean).join(' · ')}</p>}
                            </div>
                            <dl className="grid grid-cols-2 gap-y-2 px-5 py-4 text-sm">
                                <dt className="text-white/60">Productos</dt><dd className="text-right font-semibold">{lines.length}</dd>
                                <dt className="text-white/60">Unidades</dt><dd className="text-right font-semibold">{units.toLocaleString('es-PE')}</dd>
                                <dt className="text-white/60">Fecha</dt><dd className="text-right font-semibold">{date.split('-').reverse().join('/')}</dd>
                                <dt className="self-end text-white/60">Total</dt><dd className="text-right text-2xl font-extrabold tabular-nums">{money(total)}</dd>
                            </dl>
                        </div>

                        <div className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4 dark:border-white/10 dark:bg-[#13222f]">
                            <textarea
                                value={notes}
                                onChange={(e) => setNotes(e.target.value)}
                                rows={2}
                                placeholder="Observaciones (opcional): guía de remisión, transportista…"
                                className="w-full resize-none rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm dark:border-white/15 dark:bg-[#0f1d29]"
                            />

                            {canConfirm && (
                                <label className="flex cursor-pointer items-start gap-2.5 rounded-xl bg-slate-50 p-3 text-sm dark:bg-white/5">
                                    <input type="checkbox" checked={confirmNow} onChange={(e) => setConfirmNow(e.target.checked)} className="mt-0.5 size-4 accent-[#004f7d]" />
                                    <span>
                                        <span className="font-semibold text-slate-800 dark:text-slate-100">Descontar el stock ahora</span>
                                        <span className="block text-xs text-slate-500 dark:text-slate-400">Desmárcalo para guardarla como borrador y revisarla antes.</span>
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
                                {processing ? 'Registrando…' : confirmNow ? 'Registrar salida' : 'Guardar borrador'}
                            </Button>
                            {problems.length > 0 && !errors.form && (
                                <p className="text-center text-xs text-slate-400">{problems[0]}</p>
                            )}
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

function ClientPicker({ clients, selected, onSelect }: { clients: ClientOption[]; selected: ClientOption | null; onSelect: (c: ClientOption | null) => void }) {
    const [query, setQuery] = useState('')
    const [open, setOpen] = useState(false)

    const matches = useMemo(() => {
        const q = normalize(query.trim())

        return (q ? clients.filter((c) => normalize(`${c.name} ${c.document ?? ''} ${c.province ?? ''}`).includes(q)) : clients).slice(0, 40)
    }, [clients, query])

    if (selected) {
        return (
            <div>
                <span className="mb-1 flex items-center gap-1.5 text-xs font-semibold text-slate-600 dark:text-slate-300"><Building2 className="size-3.5" /> Cliente</span>
                <div className="flex items-center gap-3 rounded-xl border-2 border-[#7cc242]/60 bg-[#7cc242]/8 px-3 py-2">
                    <div className="min-w-0 flex-1">
                        <p className="truncate text-[15px] font-semibold text-slate-900 dark:text-white">{selected.name}</p>
                        <p className="flex gap-3 text-xs text-slate-500 dark:text-slate-400">
                            {selected.document && <span>RUC/DNI {selected.document}</span>}
                            {selected.province && <span className="inline-flex items-center gap-0.5"><MapPin className="size-3" />{selected.province}</span>}
                        </p>
                    </div>
                    <button type="button" onClick={() => onSelect(null)} className="rounded-lg p-1.5 text-slate-400 hover:bg-white hover:text-rose-600 dark:hover:bg-white/10" title="Cambiar cliente">
                        <X className="size-4" />
                    </button>
                </div>
            </div>
        )
    }

    return (
        <div className="relative">
            <span className="mb-1 flex items-center gap-1.5 text-xs font-semibold text-slate-600 dark:text-slate-300"><Building2 className="size-3.5" /> Cliente</span>
            <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 focus-within:border-[#004f7d] dark:border-white/15 dark:bg-[#0f1d29]">
                <Search className="size-4 text-slate-400" />
                <input
                    autoFocus
                    value={query}
                    onChange={(e) => {
                        setQuery(e.target.value)
                        setOpen(true)
                    }}
                    onFocus={() => setOpen(true)}
                    onBlur={() => setTimeout(() => setOpen(false), 150)}
                    onKeyDown={(e) => {
                        if (e.key === 'Enter' && matches[0]) {
                            e.preventDefault()
                            onSelect(matches[0])
                        }
                    }}
                    placeholder="Nombre, RUC o ciudad del cliente…"
                    className="h-11 min-w-0 flex-1 bg-transparent text-sm outline-none"
                />
            </div>
            {open && (
                <ul className="absolute inset-x-0 top-full z-30 mt-1 max-h-72 overflow-y-auto rounded-xl border border-slate-200 bg-white p-1 shadow-xl dark:border-white/10 dark:bg-[#13222f]">
                    {matches.length === 0 && <li className="p-3 text-center text-sm text-slate-500">No hay clientes con ese dato. Regístralo primero en Clientes.</li>}
                    {matches.map((c) => (
                        <li key={c.id}>
                            <button
                                type="button"
                                onMouseDown={(e) => e.preventDefault()}
                                onClick={() => onSelect(c)}
                                className="w-full rounded-lg px-3 py-2 text-left hover:bg-[#004f7d]/8 dark:hover:bg-white/5"
                            >
                                <span className="block text-sm font-semibold text-slate-800 dark:text-slate-100">{c.name}</span>
                                <span className="block text-xs text-slate-500">{[c.document, c.province].filter(Boolean).join(' · ') || 'Sin documento'}</span>
                            </button>
                        </li>
                    ))}
                </ul>
            )}
        </div>
    )
}
