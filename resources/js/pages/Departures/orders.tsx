import { Head, Link, router, usePage, usePoll } from '@inertiajs/react'
import { Check, Copy, Printer, RefreshCw, RotateCcw, ScanBarcode, X } from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { Notice, Panel, cellInputClass, expiryTone, fieldClass, fmtDate, tdClass, thClass } from '@/components/doc-form'
import { Button } from '@/components/ui/button'
import { useCan } from '@/hooks/use-can'
import type { PageProps } from '@/types'
import { money, orderSummaryText, STATUS, stockTone, when } from '../Orders/shared'
import type { OrderItemRow, OrderRow } from '../Orders/shared'
import { DeparturesTabs } from './components/DeparturesTabs'

interface Props extends PageProps {
    open: OrderRow[]
    done: OrderRow[]
}

type Lot = NonNullable<OrderItemRow['lots']>[number]
type Counts = Record<number, number>

/** Avance de un pedido en preparación: unidades verificadas, cantidad a despachar y líneas quitadas */
interface Progress {
    picked: Counts
    qty: Counts
    removed?: Record<number, boolean>
}

const PROGRESS_KEY = 'lafaryat-picking'

let audio: AudioContext | null = null

/** Pitido corto para cada lectura del lector de barras */
function beep(kind: 'ok' | 'warn' | 'error') {
    try {
        audio ??= new AudioContext()
        const osc = audio.createOscillator()
        const gain = audio.createGain()
        osc.type = kind === 'error' ? 'square' : 'sine'
        osc.frequency.value = kind === 'ok' ? 880 : kind === 'warn' ? 520 : 200
        gain.gain.value = 0.07
        osc.connect(gain).connect(audio.destination)
        osc.start()
        osc.stop(audio.currentTime + (kind === 'error' ? 0.35 : 0.12))
    } catch {
        // Sin audio disponible: solo se ve el aviso
    }
}

/** De qué lotes sacar la cantidad: primero el que vence antes (FEFO) */
function fefoPlan(lots: Lot[], qty: number) {
    let left = qty

    return lots
        .map((lot) => {
            const take = Math.min(left, lot.quantity)
            left -= take

            return { ...lot, take }
        })
        .filter((lot) => lot.take > 0)
}

function waited(iso: string | null, now: number): { label: string; late: boolean } {
    if (!iso) {
        return { label: '—', late: false }
    }

    const minutes = Math.max(0, Math.round((now - new Date(iso).getTime()) / 60000))
    const label = minutes < 1 ? 'recién' : minutes < 60 ? `hace ${minutes} min` : minutes < 1440 ? `hace ${Math.floor(minutes / 60)} h` : `hace ${Math.floor(minutes / 1440)} d`

    return { label, late: minutes >= 120 }
}

const units = (order: OrderRow) => order.items.reduce((s, i) => s + i.quantity, 0)

/** Lo que se puede despachar de cada línea según el stock físico */
const availableQty = (item: OrderItemRow) => Math.min(item.quantity, Math.max(0, item.stock ?? 0))

const sameCode = (a: string, b: string | null | undefined) => {
    if (!b) {
        return false
    }

    const x = a.trim().toUpperCase()
    const y = b.trim().toUpperCase()

    return x === y || (/^\d+$/.test(x) && /^\d+$/.test(y) && x.replace(/^0+/, '') === y.replace(/^0+/, ''))
}

/** Almacén: bandeja con los pedidos de los representantes. Se despacha completo o lo disponible. */
export default function DepartureOrders({ open, done }: Props) {
    const { auth } = usePage().props as unknown as PageProps
    const can = useCan()
    const canProcess = can('order_processing.confirm')
    const me = auth.user.id

    const [now, setNow] = useState(() => Date.now())
    const [synced, setSynced] = useState(() => Date.now())
    useEffect(() => {
        const t = setInterval(() => setNow(Date.now()), 30_000)

        return () => clearInterval(t)
    }, [])

    // Avisa con un sonido cuando llega un pedido nuevo
    const known = useRef<Set<number> | null>(null)
    const [fresh, setFresh] = useState<Set<number>>(new Set())

    function onRefresh(page: { props: unknown }) {
        const list = (page.props as Props).open
        const arrived = known.current ? list.filter((o) => !known.current!.has(o.id)).map((o) => o.id) : []

        if (arrived.length) {
            beep('warn')
            setFresh((f) => new Set([...f, ...arrived]))
        }

        known.current = new Set(list.map((o) => o.id))
        setSynced(Date.now())
        setNow(Date.now())
    }

    if (known.current === null) {
        known.current = new Set(open.map((o) => o.id))
    }

    // La bandeja se actualiza sola cada 20 s
    usePoll(20_000, { only: ['open', 'done'], onSuccess: onRefresh })

    const queue = useMemo(() => {
        const rank = (o: OrderRow) => (o.status === 'taken' && o.taken_by === me ? 0 : o.status === 'taken' ? 2 : 1)

        return [...open].sort((a, b) => rank(a) - rank(b) || (a.created_at ?? '').localeCompare(b.created_at ?? ''))
    }, [open, me])

    const [selectedId, setSelectedId] = useState<number | null>(queue[0]?.id ?? null)
    const selected = open.find((o) => o.id === selectedId) ?? queue[0] ?? null

    // Avance guardado en el equipo por si se recarga la página
    const [progress, setProgress] = useState<Record<number, Progress>>(() => {
        try {
            return JSON.parse(localStorage.getItem(PROGRESS_KEY) ?? '{}')
        } catch {
            return {}
        }
    })
    useEffect(() => {
        const alive = Object.fromEntries(Object.entries(progress).filter(([id]) => open.some((o) => o.id === Number(id))))
        localStorage.setItem(PROGRESS_KEY, JSON.stringify(alive))
    }, [progress, open])

    const pending = open.filter((o) => o.status === 'pending').length
    const today = new Date().toDateString()
    const doneToday = done.filter((o) => o.processed_at && new Date(o.processed_at).toDateString() === today && o.status !== 'cancelled').length
    const syncedMin = Math.max(0, Math.round((now - synced) / 60000))

    return (
        <>
            <Head title="Atender pedidos" />
            <div className="lafaryat-page">
                <div className="lafaryat-page-header">
                    <div>
                        <h1>Salidas</h1>
                        <p>Pedidos de los representantes.</p>
                    </div>
                </div>

                <DeparturesTabs active="orders" openOrders={open.length} />

                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-slate-600 dark:text-slate-300">
                    <Counter value={pending} label="por atender" tone="bg-amber-100 text-amber-900 dark:bg-amber-500/15 dark:text-amber-200" />
                    <Counter value={open.length - pending} label="en preparación" tone="bg-sky-100 text-sky-900 dark:bg-sky-500/15 dark:text-sky-200" />
                    <Counter value={doneToday} label="atendidos hoy" tone="bg-emerald-100 text-emerald-900 dark:bg-emerald-500/15 dark:text-emerald-200" />
                    <button type="button" onClick={() => router.reload({ only: ['open', 'done'], onSuccess: onRefresh })} className="ml-auto inline-flex items-center gap-1 text-xs text-slate-500 hover:text-[#004f7d]">
                        <RefreshCw className="size-3.5" /> Actualizado {syncedMin === 0 ? 'hace un momento' : `hace ${syncedMin} min`}
                    </button>
                </div>

                {open.length === 0 ? (
                    <Notice tone="info">No hay pedidos por atender.</Notice>
                ) : (
                    <div className="grid items-start gap-4 lg:grid-cols-[20rem_minmax(0,1fr)]">
                        <Panel title="Pedidos recibidos" className="lg:sticky lg:top-4">
                            <ul className="max-h-[calc(100svh-16rem)] overflow-y-auto lafaryat-sidebar-scroll">
                                {queue.map((o) => {
                                    const wait = waited(o.created_at, now)
                                    const active = o.id === selected?.id

                                    return (
                                        <li key={o.id}>
                                            <button
                                                type="button"
                                                onClick={() => {
                                                    setSelectedId(o.id)
                                                    setFresh((f) => {
                                                        const n = new Set(f)
                                                        n.delete(o.id)

                                                        return n
                                                    })
                                                }}
                                                className={`block w-full border-b border-l-4 border-b-slate-100 px-3 py-2.5 text-left dark:border-b-white/5 ${STATUS[o.status].accent} ${active ? 'bg-[#004f7d]/8 dark:bg-white/8' : 'hover:bg-slate-50 dark:hover:bg-white/5'}`}
                                            >
                                                <span className="flex items-baseline justify-between gap-2 text-xs">
                                                    <span className="font-semibold text-slate-700 dark:text-slate-200">
                                                        {o.number}
                                                        {fresh.has(o.id) && <span className="ml-1.5 rounded bg-[#7cc242] px-1 py-px text-[10px] font-semibold text-white">NUEVO</span>}
                                                    </span>
                                                    <span className={wait.late ? 'font-semibold text-rose-600' : 'text-slate-500'}>{wait.label}</span>
                                                </span>
                                                <span className="mt-0.5 block truncate text-sm font-medium text-slate-900 dark:text-white">{o.client}</span>
                                                <span className="block truncate text-xs text-slate-500">
                                                    {o.seller} · {o.items.length} productos · {units(o)} u.
                                                </span>
                                                {o.status === 'taken' && (
                                                    <span className="mt-1 inline-block rounded bg-sky-100 px-1.5 py-px text-xs text-sky-800 dark:bg-sky-500/15 dark:text-sky-200">
                                                        {o.taken_by === me ? 'En preparación (tú)' : `En preparación: ${o.taker}`}
                                                    </span>
                                                )}
                                            </button>
                                        </li>
                                    )
                                })}
                            </ul>
                        </Panel>

                        {selected && (
                            <OrderPanel
                                key={selected.id}
                                order={selected}
                                me={me}
                                canProcess={canProcess}
                                state={progress[selected.id] ?? { picked: {}, qty: {} }}
                                setState={(next) => setProgress((p) => ({ ...p, [selected.id]: next }))}
                                onFinished={() => {
                                    setProgress((p) => {
                                        const n = { ...p }
                                        delete n[selected.id]

                                        return n
                                    })
                                    setSelectedId(queue.find((o) => o.id !== selected.id)?.id ?? null)
                                }}
                            />
                        )}
                    </div>
                )}

                <DoneList done={done} />
            </div>
        </>
    )
}

function OrderPanel({ order, me, canProcess, state, setState, onFinished }: {
    order: OrderRow
    me: number
    canProcess: boolean
    state: Progress
    setState: (s: Progress) => void
    onFinished: () => void
}) {
    const mine = order.status === 'taken' && order.taken_by === me
    const working = mine && canProcess
    const removed = state.removed ?? {}
    const isRemoved = (i: OrderItemRow) => !!removed[i.id]
    const qtyOf = (i: OrderItemRow) => (isRemoved(i) ? 0 : (state.qty[i.id] ?? availableQty(i)))
    const pickedOf = (i: OrderItemRow) => Math.min(state.picked[i.id] ?? 0, qtyOf(i))

    const [scan, setScan] = useState('')
    const [feedback, setFeedback] = useState<{ kind: 'ok' | 'warn' | 'error'; text: string } | null>(null)
    const [notes, setNotes] = useState('')
    const [rejecting, setRejecting] = useState(false)
    const [busy, setBusy] = useState(false)
    const scanner = useRef<HTMLInputElement>(null)

    useEffect(() => {
        if (working) {
            scanner.current?.focus()
        }
    }, [working])

    const kept = order.items.filter((i) => !isRemoved(i))
    const removedItems = order.items.filter(isRemoved)
    const asked = units(order)
    const target = order.items.reduce((s, i) => s + qtyOf(i), 0)
    const verified = order.items.reduce((s, i) => s + pickedOf(i), 0)
    const canFull = kept.length > 0 && kept.every((i) => (i.stock ?? 0) >= i.quantity)

    const setQty = (item: OrderItemRow, value: number) => setState({
        ...state,
        qty: { ...state.qty, [item.id]: value },
        picked: { ...state.picked, [item.id]: Math.min(state.picked[item.id] ?? 0, value) },
    })
    const setPicked = (item: OrderItemRow, value: number) => setState({ ...state, picked: { ...state.picked, [item.id]: Math.max(0, value) } })
    const setRemoved = (item: OrderItemRow, value: boolean) => setState({ ...state, removed: { ...removed, [item.id]: value } })

    /** Pedido completo: todo lo que pidió el representante. Lo disponible: lo que alcanza el stock. */
    function fill(mode: 'full' | 'available') {
        setState({
            ...state,
            qty: Object.fromEntries(order.items.map((i) => [i.id, mode === 'full' ? i.quantity : availableQty(i)])),
        })
    }

    function onScan() {
        const raw = scan.trim()
        setScan('')

        if (!raw) {
            return
        }

        // "5*código" suma 5 unidades de una vez
        const multi = raw.match(/^(\d{1,3})\s*[*xX]\s*(.+)$/)
        const times = multi ? parseInt(multi[1]) : 1
        const code = multi ? multi[2] : raw
        const item = order.items.find((i) => sameCode(code, i.barcode) || sameCode(code, i.code))

        if (!item) {
            beep('error')
            setFeedback({ kind: 'error', text: `El código ${code} no es de este pedido.` })

            return
        }

        const goal = qtyOf(item)
        const current = pickedOf(item)

        if (current >= goal) {
            beep('warn')
            setFeedback({ kind: 'warn', text: goal === 0 ? `${item.product}: esta línea no se despacha.` : `${item.product}: ya están las ${goal} unidades.` })

            return
        }

        const next = Math.min(goal, current + times)
        setPicked(item, next)
        beep('ok')
        setFeedback({ kind: 'ok', text: `${item.product}: ${next} de ${goal}` })
    }

    function send(url: string, data: Record<string, unknown> = {}, finish = false) {
        setBusy(true)
        router.patch(url, data as never, {
            preserveScroll: true,
            onSuccess: () => finish && onFinished(),
            onFinish: () => setBusy(false),
        })
    }

    function confirm() {
        const message = target === 0
            ? 'No se despacha ninguna unidad: el pedido quedará rechazado. ¿Continuar?'
            : `Se registrará la salida de ${target} de ${asked} unidades para ${order.client}.${removedItems.length ? `\nProductos quitados: ${removedItems.length}.` : ''}\n\n¿Confirmar despacho?`

        if (!window.confirm(message)) {
            return
        }

        // El representante ve qué productos quitó almacén
        const note = [notes.trim(), removedItems.length ? `Quitados por almacén: ${removedItems.map((i) => i.product).join(', ')}.` : '']
            .filter(Boolean)
            .join(' ')
            .slice(0, 500)

        send(`/orders/${order.id}/confirm`, { items: Object.fromEntries(order.items.map((i) => [i.id, qtyOf(i)])), notes: note }, true)
    }

    return (
        <section className="space-y-3">
            <Panel
                title={(
                    <span className="flex flex-wrap items-center gap-2">
                        <span className="text-base">{order.client}</span>
                        <span className={`rounded px-2 py-0.5 text-xs font-semibold ${STATUS[order.status].className}`}>{STATUS[order.status].label}</span>
                    </span>
                )}
                actions={(
                    <>
                        <Button variant="outline" size="sm" onClick={() => window.print()} className="gap-1.5">
                            <Printer className="size-4" /> Imprimir
                        </Button>
                        {canProcess && order.status === 'pending' && (
                            <Button size="sm" disabled={busy} onClick={() => send(`/orders/${order.id}/take`)} className="bg-[#7cc242] font-semibold text-[#0b2a12] hover:bg-[#8fd156]">
                                Tomar pedido
                            </Button>
                        )}
                        {canProcess && order.status === 'taken' && (
                            <Button variant="outline" size="sm" disabled={busy} onClick={() => send(`/orders/${order.id}/release`)}>
                                Devolver a pendientes
                            </Button>
                        )}
                    </>
                )}
            >
                <div className="space-y-2 px-4 py-3 text-sm">
                    <p className="text-slate-600 dark:text-slate-300">
                        {order.number} · {order.client_province && `${order.client_province} · `}Representante: <b>{order.seller}</b> · {when(order.created_at)}
                    </p>
                    {order.notes && <Notice tone="warn">Nota del representante: {order.notes}</Notice>}
                    {order.status === 'taken' && !mine && <Notice tone="info">Lo está preparando {order.taker}. Solo esa persona puede confirmarlo.</Notice>}
                </div>

                {working && (
                    <div className="flex flex-wrap items-center gap-2 border-t border-slate-200 px-4 py-2.5 dark:border-white/10">
                        <span className="text-xs font-medium text-slate-600 dark:text-slate-300">Despachar:</span>
                        <Button
                            size="sm"
                            className="bg-emerald-600 text-white hover:bg-emerald-700"
                            disabled={!canFull}
                            onClick={() => fill('full')}
                            title={canFull ? 'Todas las cantidades pedidas' : 'No alcanza el stock para el pedido completo'}
                        >
                            Pedido completo
                        </Button>
                        <Button variant="outline" size="sm" onClick={() => fill('available')} title="Lo que alcanza el stock de cada producto" className="border-orange-300 text-orange-700 hover:bg-orange-50 hover:text-orange-800">
                            Lo disponible
                        </Button>
                        <span className="ml-auto flex min-w-64 flex-1 items-center gap-2 sm:flex-none">
                            <ScanBarcode className="size-4 shrink-0 text-slate-400" />
                            <input
                                ref={scanner}
                                value={scan}
                                onChange={(e) => setScan(e.target.value)}
                                onKeyDown={(e) => {
                                    if (e.key === 'Enter') {
                                        e.preventDefault()
                                        onScan()
                                    }
                                }}
                                placeholder="Código de barras"
                                className={`${fieldClass} h-8`}
                            />
                        </span>
                    </div>
                )}
                {working && feedback && (
                    <p className={`px-4 pb-2 text-xs ${feedback.kind === 'error' ? 'text-rose-600' : feedback.kind === 'warn' ? 'text-amber-600' : 'text-emerald-700'}`}>{feedback.text}</p>
                )}

                <div className="overflow-x-auto">
                    <table className="w-full min-w-[880px] text-sm">
                        <thead>
                            <tr>
                                <th className={`${thClass} w-10 text-center`}>N°</th>
                                <th className={`${thClass} w-20`}>Código</th>
                                <th className={thClass}>Producto</th>
                                <th className={`${thClass} w-20 text-right`}>Pedido</th>
                                <th className={`${thClass} w-20 text-right`}>Stock</th>
                                <th className={`${thClass} w-24 text-right`}>Despachar</th>
                                <th className={`${thClass} w-56`}>Lote · vence</th>
                                {working && <th className={`${thClass} w-16 text-center`}>Verif.</th>}
                                {working && <th className={`${thClass} w-24`} />}
                            </tr>
                        </thead>
                        <tbody>
                            {order.items.map((item, idx) => {
                                const gone = isRemoved(item)
                                const goal = qtyOf(item)
                                const picked = pickedOf(item)
                                const stock = item.stock ?? 0
                                const plan = fefoPlan(item.lots ?? [], goal)
                                const short = !gone && goal < item.quantity

                                return (
                                    <tr key={item.id} className={gone ? 'bg-slate-50 text-slate-400 dark:bg-white/5' : ''}>
                                        <td className={`${tdClass} text-center text-slate-500`}>{idx + 1}</td>
                                        <td className={`${tdClass} font-mono text-xs`}>{item.code}</td>
                                        <td className={tdClass}>
                                            <span className={`block leading-snug ${gone ? 'line-through' : 'text-slate-900 dark:text-white'}`}>{item.product}</span>
                                            <span className="block text-xs text-slate-500">
                                                {item.laboratory}
                                                {!!item.reserved_others && !gone && ` · ${item.reserved_others} separados en otros pedidos`}
                                            </span>
                                        </td>
                                        <td className={`${tdClass} text-right tabular-nums`}>{item.quantity}</td>
                                        <td className={`${tdClass} text-right`}>
                                            {gone ? <span className="tabular-nums">{stock}</span> : <span className={`inline-block min-w-10 rounded-full px-2 py-0.5 text-center text-xs font-semibold tabular-nums ${stockTone(stock, item.quantity)}`}>{stock}</span>}
                                        </td>
                                        <td className={`${tdClass} text-right`}>
                                            {gone ? (
                                                <span className="text-xs">Quitado</span>
                                            ) : working ? (
                                                <input
                                                    type="number"
                                                    min={0}
                                                    max={Math.min(item.quantity, stock)}
                                                    value={goal}
                                                    onChange={(e) => setQty(item, Math.min(Math.min(item.quantity, stock), Math.max(0, parseInt(e.target.value) || 0)))}
                                                    className={`${cellInputClass} text-right font-semibold ${short ? 'border-amber-400' : ''}`}
                                                />
                                            ) : (
                                                <span className={`tabular-nums ${short ? 'font-semibold text-amber-600' : ''}`}>{goal}</span>
                                            )}
                                        </td>
                                        <td className={`${tdClass} text-xs`}>
                                            {gone ? '' : goal === 0 ? (
                                                <span className="text-rose-600">{stock <= 0 ? 'Sin stock' : 'No se despacha'}</span>
                                            ) : plan.length ? (
                                                plan.map((lot) => (
                                                    <span key={lot.id} className="block">
                                                        <span className="font-mono">{lot.number}</span> ({lot.take}) · <span className={expiryTone(lot.expires)}>{fmtDate(lot.expires)}</span>
                                                    </span>
                                                ))
                                            ) : (
                                                <span className="text-amber-600">Sin lotes activos</span>
                                            )}
                                        </td>
                                        {working && (
                                            <td className={`${tdClass} text-center`}>
                                                {!gone && goal > 0 && (
                                                    <button
                                                        type="button"
                                                        onClick={() => setPicked(item, picked >= goal ? 0 : goal)}
                                                        className={`inline-flex h-7 min-w-12 items-center justify-center rounded border px-1.5 text-xs tabular-nums ${picked >= goal ? 'border-emerald-500 bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10' : 'border-slate-300 text-slate-500 hover:border-slate-400'}`}
                                                        title={picked >= goal ? 'Desmarcar' : 'Marcar como sacado'}
                                                    >
                                                        {picked >= goal ? <Check className="size-4" /> : `${picked}/${goal}`}
                                                    </button>
                                                )}
                                            </td>
                                        )}
                                        {working && (
                                            <td className={`${tdClass} text-right`}>
                                                {gone ? (
                                                    <button type="button" onClick={() => setRemoved(item, false)} className="inline-flex items-center gap-1 rounded px-2 py-1 text-xs text-[#004f7d] hover:bg-slate-100 dark:text-sky-300">
                                                        <RotateCcw className="size-3.5" /> Restaurar
                                                    </button>
                                                ) : (
                                                    <button type="button" onClick={() => setRemoved(item, true)} className="inline-flex items-center gap-1 rounded px-2 py-1 text-xs text-rose-700 hover:bg-rose-50" title="Quitar este producto del pedido">
                                                        <X className="size-3.5" /> Quitar
                                                    </button>
                                                )}
                                            </td>
                                        )}
                                    </tr>
                                )
                            })}
                        </tbody>
                        <tfoot>
                            <tr className="font-semibold">
                                <td colSpan={3} className="px-2 py-2 text-right text-slate-600">Total</td>
                                <td className="px-2 py-2 text-right tabular-nums">{asked}</td>
                                <td />
                                <td className="px-2 py-2 text-right tabular-nums">{target}</td>
                                <td colSpan={working ? 3 : 1} />
                            </tr>
                        </tfoot>
                    </table>
                </div>

                {working && (
                    <div className="space-y-2 border-t border-slate-200 p-4 dark:border-white/10">
                        <p className="text-sm text-slate-600 dark:text-slate-300">
                            Se despachan <b>{target}</b> de {asked} unidades
                            {removedItems.length > 0 && <> · {removedItems.length} producto(s) quitado(s)</>}
                            {target > 0 && <> · verificadas {verified}/{target}</>}
                        </p>
                        <input
                            value={notes}
                            onChange={(e) => setNotes(e.target.value)}
                            placeholder={rejecting ? 'Motivo del rechazo' : 'Opcional'}
                            maxLength={500}
                            className={fieldClass}
                        />
                        <div className="flex flex-wrap justify-end gap-2">
                            {rejecting ? (
                                <>
                                    <Button variant="outline" onClick={() => setRejecting(false)}>Volver</Button>
                                    <Button variant="destructive" disabled={busy || !notes.trim()} onClick={() => send(`/orders/${order.id}/reject`, { reason: notes }, true)}>Rechazar pedido</Button>
                                </>
                            ) : (
                                <>
                                    <Button variant="outline" onClick={() => setRejecting(true)} className="text-rose-700">Rechazar</Button>
                                    <Button disabled={busy} onClick={confirm} className="bg-[#004f7d] px-6 font-semibold hover:bg-[#003d61]">
                                        Confirmar despacho ({target} u.)
                                    </Button>
                                </>
                            )}
                        </div>
                    </div>
                )}
            </Panel>

            <PickingSheet order={order} qtyOf={qtyOf} />
        </section>
    )
}

/** Hoja impresa para sacar el pedido del almacén (lote, vencimiento y casilla para marcar) */
function PickingSheet({ order, qtyOf }: { order: OrderRow; qtyOf: (i: OrderItemRow) => number }) {
    return (
        <div className="lafaryat-print-area hidden bg-white p-6 text-black print:block">
            <h1 className="text-xl font-bold">Hoja de despacho · {order.number}</h1>
            <p className="text-sm">Cliente: <b>{order.client}</b>{order.client_province && ` (${order.client_province})`} · Representante: {order.seller} · Pedido {when(order.created_at)}</p>
            {order.notes && <p className="mt-1 text-sm">Nota: {order.notes}</p>}
            <table className="mt-4 w-full border-collapse text-sm">
                <thead>
                    <tr className="border-b-2 border-black text-left">
                        <th className="py-1.5">✓</th>
                        <th>Producto</th>
                        <th>Lote</th>
                        <th>Vence</th>
                        <th className="text-right">Sacar</th>
                        <th className="text-right">Pedido</th>
                    </tr>
                </thead>
                <tbody>
                    {order.items.flatMap((item) => {
                        const plan = fefoPlan(item.lots ?? [], qtyOf(item))
                        const rows = plan.length ? plan : [null]

                        return rows.map((lot, idx) => (
                            <tr key={`${item.id}-${idx}`} className="border-b border-gray-300 align-top">
                                <td className="py-2 pr-2">☐</td>
                                <td className="pr-2">{idx === 0 && <><b>{item.product}</b><br /><span className="text-xs">{item.code && `Cód. ${item.code} · `}{item.laboratory}</span></>}</td>
                                <td className="font-mono">{lot?.number ?? '—'}</td>
                                <td>{fmtDate(lot?.expires)}</td>
                                <td className="text-right font-bold">{lot ? lot.take : 0}</td>
                                <td className="text-right">{idx === 0 ? item.quantity : ''}</td>
                            </tr>
                        ))
                    })}
                </tbody>
            </table>
            <div className="mt-10 grid grid-cols-2 gap-10 text-sm">
                <p className="border-t border-black pt-1">Preparó</p>
                <p className="border-t border-black pt-1">Revisó</p>
            </div>
        </div>
    )
}

function DoneList({ done }: { done: OrderRow[] }) {
    const [copied, setCopied] = useState<number | null>(null)

    if (done.length === 0) {
        return null
    }

    async function copy(order: OrderRow) {
        try {
            await navigator.clipboard.writeText(orderSummaryText(order))
            setCopied(order.id)
            setTimeout(() => setCopied(null), 2000)
        } catch {
            window.prompt('Copia el resumen:', orderSummaryText(order))
        }
    }

    return (
        <Panel title="Atendidos recientemente" className="print:hidden">
            <div className="overflow-x-auto">
                <table className="w-full min-w-[760px] text-sm">
                    <thead>
                        <tr>
                            <th className={thClass}>Pedido</th>
                            <th className={thClass}>Cliente</th>
                            <th className={thClass}>Estado</th>
                            <th className={`${thClass} text-right`}>Despachado</th>
                            <th className={`${thClass} text-right`}>Total</th>
                            <th className={thClass}>Atendido</th>
                            <th className={thClass} />
                        </tr>
                    </thead>
                    <tbody>
                        {done.map((o) => {
                            const given = o.items.reduce((s, i) => s + (i.confirmed_quantity ?? 0), 0)

                            return (
                                <tr key={o.id}>
                                    <td className={`${tdClass} font-semibold`}>{o.number}</td>
                                    <td className={tdClass}>
                                        <span className="block leading-snug">{o.client}</span>
                                        <span className="block text-xs text-slate-500">{o.seller}{o.warehouse_notes && ` · ${o.warehouse_notes}`}</span>
                                    </td>
                                    <td className={tdClass}><span className={`rounded px-2 py-0.5 text-xs font-semibold ${STATUS[o.status].className}`}>{STATUS[o.status].label}</span></td>
                                    <td className={`${tdClass} text-right tabular-nums ${given < units(o) ? 'text-rose-700 dark:text-rose-300' : ''}`}>{given} / {units(o)}</td>
                                    <td className={`${tdClass} text-right tabular-nums`}>{money(o.total)}</td>
                                    <td className={`${tdClass} text-slate-600`}>{when(o.processed_at)}{o.taker && <span className="block text-xs text-slate-400">{o.taker}</span>}</td>
                                    <td className={`${tdClass} whitespace-nowrap text-right`}>
                                        <button type="button" onClick={() => copy(o)} className="rounded px-2 py-1 text-xs text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-white/5" title="Copiar resumen para WhatsApp">
                                            <Copy className="mr-1 inline size-3.5" />{copied === o.id ? 'Copiado' : 'Copiar'}
                                        </button>
                                        {o.departure_id && (
                                            <Link href={`/departures/${o.departure_id}`} className="rounded px-2 py-1 text-xs text-[#004f7d] hover:bg-slate-100 dark:text-sky-300">Ver salida</Link>
                                        )}
                                    </td>
                                </tr>
                            )
                        })}
                    </tbody>
                </table>
            </div>
        </Panel>
    )
}

function Counter({ value, label, tone }: { value: number; label: string; tone: string }) {
    return (
        <span className={`inline-flex items-baseline gap-1.5 rounded-md px-2.5 py-1 ${tone}`}>
            <b className="text-base tabular-nums">{value}</b> {label}
        </span>
    )
}
