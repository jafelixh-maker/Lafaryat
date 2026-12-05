import { Head, Link, router } from '@inertiajs/react'
import { ArrowLeft, X } from 'lucide-react'
import { useRef, useState } from 'react'
import { ClientPicker } from '@/components/client-picker'
import type { ClientOption } from '@/components/client-picker'
import { Field, Notice, Panel, cellInputClass, expiryTone, fieldClass, fmtDate, money, tdClass, thClass } from '@/components/doc-form'
import { ProductPicker } from '@/components/product-picker'
import type { PickerProduct, ProductPickerHandle } from '@/components/product-picker'
import { Button } from '@/components/ui/button'
import { todayLocal } from '@/lib/date'
import type { Batch, PageProps } from '@/types'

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


/** Lotes con stock y sin vencer, primero el que vence antes (FEFO) */
function sortFefo(lots: Batch[]): Batch[] {
    const today = todayLocal()

    return [...lots]
        .filter((b) => b.current_quantity > 0 && (!b.expiration_date || b.expiration_date.slice(0, 10) >= today))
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

            return [...prev, { product, lots: sortFefo(product.active_batches ?? []), lot: 'auto', quantity: 1, price: parseFloat(product.sale_price) || 0 }]
        })
    }

    const update = (i: number, patch: Partial<Line>) => setLines((prev) => prev.map((l, idx) => (idx === i ? { ...l, ...patch } : l)))

    const units = lines.reduce((s, l) => s + l.quantity, 0)
    const total = lines.reduce((s, l) => s + l.quantity * l.price, 0)

    const problems = [
        !client && 'Elige el cliente.',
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
            // La salida descuenta el stock al registrarse; quien no puede aprobar la deja pendiente
            auto_confirm: canConfirm,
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
                        <Button variant="outline" size="icon" asChild>
                            <Link href="/departures" title="Volver"><ArrowLeft className="size-4" /></Link>
                        </Button>
                        <div>
                            <h1>Registrar salida</h1>
                            <p>Despacho de productos a un cliente. Se descuenta del lote que vence primero.</p>
                        </div>
                    </div>
                </div>

                {pendingOrders > 0 && (
                    <Notice tone="warn">
                        Hay {pendingOrders} pedido{pendingOrders === 1 ? '' : 's'} de representantes por atender.{' '}
                        <Link href="/departures/orders" className="font-semibold underline">Ir a Atender pedidos</Link>
                    </Notice>
                )}

                <Panel title="Datos de la salida">
                    <div className="grid gap-3 p-4 md:grid-cols-[minmax(0,1fr)_10rem]">
                        <ClientPicker
                            autoFocus
                            clients={clients}
                            selected={client}
                            onSelect={(c) => {
                                setClientId(c?.id ?? null)
                                setErrors({})

                                if (c) {
                                    setTimeout(() => picker.current?.focus(), 50)
                                }
                            }}
                        />
                        <Field label="Fecha">
                            <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className={fieldClass} />
                        </Field>
                        <Field label="Observaciones" className="md:col-span-2">
                            <input value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Guía de remisión, transportista… (opcional)" className={fieldClass} />
                        </Field>
                    </div>
                </Panel>

                <Panel title="Productos" actions={<span className="text-xs text-slate-500">{lines.length} producto(s) · {units.toLocaleString('es-PE')} unidades</span>}>
                    <div className="p-4 pb-3">
                        <ProductPicker ref={picker} onPick={addProduct} requireStock />
                    </div>
                    <div className="overflow-x-auto">
                        <table className="w-full min-w-[900px] text-sm">
                            <thead>
                                <tr>
                                    <th className={`${thClass} w-10 text-center`}>N°</th>
                                    <th className={`${thClass} w-20`}>Código</th>
                                    <th className={thClass}>Producto</th>
                                    <th className={`${thClass} w-52`}>Lote</th>
                                    <th className={`${thClass} w-24`}>Vence</th>
                                    <th className={`${thClass} w-20 text-right`}>Disp.</th>
                                    <th className={`${thClass} w-24 text-right`}>Cantidad</th>
                                    <th className={`${thClass} w-24 text-right`}>P. unit.</th>
                                    <th className={`${thClass} w-28 text-right`}>Importe</th>
                                    <th className={`${thClass} w-10`} />
                                </tr>
                            </thead>
                            <tbody>
                                {lines.length === 0 && (
                                    <tr>
                                        <td colSpan={10} className="px-4 py-8 text-center text-sm text-slate-500">
                                            Escanea el código de barras o busca el producto arriba. Si escaneas dos veces el mismo, suma una unidad.
                                        </td>
                                    </tr>
                                )}
                                {lines.map((line, i) => {
                                    const max = available(line)
                                    const over = line.quantity > max
                                    const plan = allocate(line)

                                    return (
                                        <tr key={line.product.id} className={over ? 'bg-rose-50 dark:bg-rose-500/10' : ''}>
                                            <td className={`${tdClass} text-center text-slate-500`}>{i + 1}</td>
                                            <td className={`${tdClass} font-mono text-xs text-slate-600`}>{line.product.sku}</td>
                                            <td className={tdClass}>
                                                <span className="block leading-snug text-slate-900 dark:text-white">{line.product.name}</span>
                                                <span className="block text-xs text-slate-500">{line.product.laboratory?.name}</span>
                                            </td>
                                            <td className={tdClass}>
                                                <select
                                                    value={line.lot}
                                                    onChange={(e) => update(i, { lot: e.target.value === 'auto' ? 'auto' : Number(e.target.value) })}
                                                    className={cellInputClass}
                                                >
                                                    <option value="auto">Automático (vence primero)</option>
                                                    {line.lots.map((b) => (
                                                        <option key={b.id} value={b.id}>{b.batch_number} · {b.current_quantity} und.</option>
                                                    ))}
                                                </select>
                                                {plan.length > 1 && (
                                                    <span className="mt-0.5 block text-xs text-slate-500">
                                                        {plan.map((p) => `${p.batch.batch_number} (${p.quantity})`).join(' + ')}
                                                    </span>
                                                )}
                                                {plan.length === 1 && line.lot === 'auto' && <span className="mt-0.5 block font-mono text-xs text-slate-500">{plan[0].batch.batch_number}</span>}
                                            </td>
                                            <td className={`${tdClass} text-xs ${expiryTone(plan[0]?.batch.expiration_date)}`}>{fmtDate(plan[0]?.batch.expiration_date)}</td>
                                            <td className={`${tdClass} text-right tabular-nums text-slate-600`}>{max.toLocaleString('es-PE')}</td>
                                            <td className={tdClass}>
                                                <input
                                                    type="number"
                                                    min={1}
                                                    max={max}
                                                    value={line.quantity || ''}
                                                    onChange={(e) => update(i, { quantity: Math.max(0, parseInt(e.target.value) || 0) })}
                                                    className={`${cellInputClass} text-right font-semibold ${over ? 'border-rose-400' : ''}`}
                                                />
                                            </td>
                                            <td className={tdClass}>
                                                <input
                                                    type="number"
                                                    step="0.01"
                                                    min="0"
                                                    value={line.price || ''}
                                                    placeholder="0.00"
                                                    onChange={(e) => update(i, { price: parseFloat(e.target.value) || 0 })}
                                                    className={`${cellInputClass} text-right`}
                                                />
                                            </td>
                                            <td className={`${tdClass} text-right tabular-nums`}>{money(line.quantity * line.price)}</td>
                                            <td className={`${tdClass} text-center`}>
                                                <button type="button" onClick={() => setLines((p) => p.filter((_, idx) => idx !== i))} className="rounded p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600" title="Quitar de la lista">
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
                                        <td colSpan={6} className="px-2 py-2 text-right text-slate-600">Total</td>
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

                {(errors.form || serverError) && <Notice>{errors.form ?? serverError}</Notice>}
                {!canConfirm && <Notice tone="info">La salida quedará pendiente hasta que un jefe de almacén la apruebe.</Notice>}

                <div className="flex flex-wrap items-center justify-end gap-2">
                    <Button variant="outline" asChild>
                        <Link href="/departures">Cancelar</Link>
                    </Button>
                    <Button onClick={submit} disabled={processing} className="bg-[#004f7d] px-6 hover:bg-[#003d61]">
                        {processing ? 'Registrando…' : 'Registrar salida'}
                    </Button>
                </div>
            </div>
        </>
    )
}
