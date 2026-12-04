import { Head, Link, router, usePage, usePoll } from '@inertiajs/react'
import { AlertTriangle, Check, CheckCircle2, ClipboardList, Copy, Hand, PackageCheck, PartyPopper, Printer, RefreshCw, ScanBarcode, Undo2, XCircle } from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { QtyStepper, expiryInfo } from '@/components/qty-stepper'
import { Button } from '@/components/ui/button'
import { useCan } from '@/hooks/use-can'
import type { PageProps } from '@/types'
import { money, orderSummaryText, STATUS, when } from '../Orders/shared'
import type { OrderItemRow, OrderRow } from '../Orders/shared'
import { DeparturesTabs } from './components/DeparturesTabs'

interface Props extends PageProps {
    open: OrderRow[]
    done: OrderRow[]
}

type Lot = NonNullable<OrderItemRow['lots']>[number]
type Counts = Record<number, number>

const PROGRESS_KEY = 'lafaryat-picking'

/* ───────────── utilidades ───────────── */

let audio: AudioContext | null = null

/** Pitido corto: confirma o alerta cada lectura del lector sin mirar la pantalla */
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

/** Cómo sacar la cantidad de los lotes: primero el que vence antes (FEFO) */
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

function age(iso: string | null, now: number): { label: string; tone: string } {
    if (!iso) {
        return { label: '—', tone: 'bg-slate-100 text-slate-600' }
    }

    const minutes = Math.max(0, Math.round((now - new Date(iso).getTime()) / 60000))
    const label = minutes < 1 ? 'recién' : minutes < 60 ? `hace ${minutes} min` : minutes < 1440 ? `hace ${Math.floor(minutes / 60)} h` : `hace ${Math.floor(minutes / 1440)} d`
    const tone = minutes < 30
        ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-300'
        : minutes < 120
            ? 'bg-amber-100 text-amber-800 dark:bg-amber-500/15 dark:text-amber-300'
            : 'bg-rose-100 text-rose-800 dark:bg-rose-500/15 dark:text-rose-300'

    return { label, tone }
}

const units = (order: OrderRow) => order.items.reduce((s, i) => s + i.quantity, 0)

/** Cantidad que se puede atender de cada línea según el stock físico */
const defaultQty = (item: OrderItemRow) => Math.min(item.quantity, Math.max(0, item.stock ?? 0))

function coverage(order: OrderRow) {
    const total = units(order)
    const can = order.items.reduce((s, i) => s + defaultQty(i), 0)

    return { total, can, ratio: total ? can / total : 0 }
}

const sameCode = (a: string, b: string | null | undefined) => {
    if (!b) {
        return false
    }

    const x = a.trim().toUpperCase()
    const y = b.trim().toUpperCase()

    return x === y || (/^\d+$/.test(x) && /^\d+$/.test(y) && x.replace(/^0+/, '') === y.replace(/^0+/, ''))
}

/* ───────────── página ───────────── */

/** Almacén: cola de pedidos de los representantes, preparación con lector y confirmación */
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
        const ids = new Set(list.map((o) => o.id))
        const arrived = known.current ? list.filter((o) => !known.current!.has(o.id)).map((o) => o.id) : []

        if (arrived.length) {
            beep('warn')
            setFresh((f) => new Set([...f, ...arrived]))
        }

        known.current = ids
        setSynced(Date.now())
        setNow(Date.now())
    }

    if (known.current === null) {
        known.current = new Set(open.map((o) => o.id))
    }

    // La cola se actualiza sola cada 20 s (se pausa si la pestaña no está a la vista)
    usePoll(20_000, { only: ['open', 'done'], onSuccess: onRefresh })

    const queue = useMemo(() => {
        const rank = (o: OrderRow) => (o.status === 'taken' && o.taken_by === me ? 0 : o.status === 'taken' ? 2 : 1)

        return [...open].sort((a, b) => rank(a) - rank(b) || (a.created_at ?? '').localeCompare(b.created_at ?? ''))
    }, [open, me])

    const [selectedId, setSelectedId] = useState<number | null>(queue[0]?.id ?? null)
    const selected = open.find((o) => o.id === selectedId) ?? queue[0] ?? null

    // Avance de la preparación, guardado en el equipo por si se recarga la página
    const [progress, setProgress] = useState<Record<number, { picked: Counts; qty: Counts }>>(() => {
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
    const taken = open.length - pending
    const oldest = queue.filter((o) => o.status === 'pending')[0]
    const today = new Date().toDateString()
    const doneToday = done.filter((o) => o.processed_at && new Date(o.processed_at).toDateString() === today && o.status !== 'cancelled').length

    return (
        <>
            <Head title="Atender pedidos" />
            <div className="lafaryat-page">
                <div className="lafaryat-page-header">
                    <div>
                        <h1>Salidas</h1>
                        <p>Pedidos de los representantes: tómalo, sácalo del estante verificando con el lector y confírmalo. La salida se registra sola.</p>
                    </div>
                    <button type="button" onClick={() => router.reload({ only: ['open', 'done'], onSuccess: onRefresh })} className="flex items-center gap-1.5 text-xs text-slate-500 hover:text-[#004f7d]">
                        <RefreshCw className="size-3.5" /> Actualizado {Math.max(0, Math.round((now - synced) / 60000)) === 0 ? 'hace un momento' : `hace ${Math.round((now - synced) / 60000)} min`}
                    </button>
                </div>

                <DeparturesTabs active="orders" openOrders={open.length} />

                <div className="grid grid-cols-2 gap-2.5 md:grid-cols-4">
                    <Stat label="Por atender" value={pending} tone="text-amber-600" />
                    <Stat label="En preparación" value={taken} tone="text-sky-600" />
                    <Stat label="Espera más larga" value={oldest ? age(oldest.created_at, now).label : '—'} tone="text-slate-800 dark:text-white" />
                    <Stat label="Atendidos hoy" value={doneToday} tone="text-emerald-600" />
                </div>

                {open.length === 0 ? (
                    <div className="flex flex-col items-center rounded-2xl border-2 border-dashed border-slate-200 bg-white py-14 text-center dark:border-white/10 dark:bg-[#13222f]">
                        <PartyPopper className="mb-3 size-12 text-[#7cc242]" />
                        <p className="text-lg font-semibold text-slate-800 dark:text-white">Todo al día</p>
                        <p className="text-sm text-slate-500">No hay pedidos por atender. Esta pantalla se actualiza sola cuando llegue uno.</p>
                    </div>
                ) : (
                    <div className="grid items-start gap-4 lg:grid-cols-[19rem_minmax(0,1fr)]">
                        {/* Cola */}
                        <aside className="space-y-2 lg:sticky lg:top-4">
                            <p className="px-1 text-xs font-bold uppercase tracking-wider text-slate-500">Cola de pedidos</p>
                            <div className="flex gap-2 overflow-x-auto pb-1 lg:max-h-[calc(100svh-15rem)] lg:flex-col lg:overflow-y-auto lg:overflow-x-visible lafaryat-sidebar-scroll">
                                {queue.map((o) => (
                                    <QueueCard
                                        key={o.id}
                                        order={o}
                                        now={now}
                                        me={me}
                                        active={o.id === selected?.id}
                                        isNew={fresh.has(o.id)}
                                        onClick={() => {
                                            setSelectedId(o.id)
                                            setFresh((f) => {
                                                const n = new Set(f)
                                                n.delete(o.id)

                                                return n
                                            })
                                        }}
                                    />
                                ))}
                            </div>
                        </aside>

                        {selected && (
                            <PickPanel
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

function Stat({ label, value, tone }: { label: string; value: number | string; tone: string }) {
    return (
        <div className="rounded-2xl border border-slate-200 bg-white px-4 py-3 dark:border-white/10 dark:bg-[#13222f]">
            <p className="text-xs font-semibold text-slate-500">{label}</p>
            <p className={`text-2xl font-extrabold tabular-nums ${tone}`}>{value}</p>
        </div>
    )
}

function QueueCard({ order, now, me, active, isNew, onClick }: { order: OrderRow; now: number; me: number; active: boolean; isNew: boolean; onClick: () => void }) {
    const wait = age(order.created_at, now)
    const cover = coverage(order)
    const mine = order.status === 'taken' && order.taken_by === me

    return (
        <button
            type="button"
            onClick={onClick}
            className={`w-64 shrink-0 rounded-2xl border-2 bg-white p-3 text-left transition-colors lg:w-full dark:bg-[#13222f] ${active
                ? 'border-[#004f7d] shadow-md dark:border-[#6cb8e6]'
                : 'border-transparent shadow-sm hover:border-[#004f7d]/30'}`}
        >
            <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-bold text-[#003a5c] dark:text-white">{order.number}</span>
                {isNew
                    ? <span className="animate-pulse rounded-md bg-[#7cc242] px-2 py-0.5 text-[11px] font-bold text-[#0b2b17]">NUEVO</span>
                    : <span className={`rounded-md px-2 py-0.5 text-[11px] font-semibold ${wait.tone}`}>{wait.label}</span>}
            </div>
            <p className="mt-0.5 truncate text-[15px] font-semibold text-slate-900 dark:text-slate-100">{order.client}</p>
            <p className="truncate text-xs text-slate-500">{[order.client_province, order.seller].filter(Boolean).join(' · ')}</p>
            <div className="mt-2 flex items-center gap-2">
                <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-slate-100 dark:bg-white/10">
                    <div
                        className={`h-full rounded-full ${cover.ratio >= 1 ? 'bg-emerald-500' : cover.ratio > 0 ? 'bg-amber-500' : 'bg-rose-500'}`}
                        style={{ width: `${Math.max(4, cover.ratio * 100)}%` }}
                    />
                </div>
                <span className="text-[11px] font-medium text-slate-500">{order.items.length} prod. · {cover.total} u.</span>
            </div>
            {order.status === 'taken' && (
                <p className={`mt-1.5 text-xs font-semibold ${mine ? 'text-sky-700 dark:text-sky-300' : 'text-slate-500'}`}>
                    {mine ? '▶ Lo estás preparando tú' : `Lo prepara ${order.taker}`}
                </p>
            )}
        </button>
    )
}

/* ───────────── preparación ───────────── */

function PickPanel({ order, me, canProcess, state, setState, onFinished }: {
    order: OrderRow
    me: number
    canProcess: boolean
    state: { picked: Counts; qty: Counts }
    setState: (s: { picked: Counts; qty: Counts }) => void
    onFinished: () => void
}) {
    const mine = order.status === 'taken' && order.taken_by === me
    const working = mine && canProcess
    const qtyOf = (i: OrderItemRow) => state.qty[i.id] ?? defaultQty(i)
    const pickedOf = (i: OrderItemRow) => Math.min(state.picked[i.id] ?? 0, qtyOf(i))

    const [scan, setScan] = useState('')
    const [feedback, setFeedback] = useState<{ kind: 'ok' | 'warn' | 'error'; text: string } | null>(null)
    const [flash, setFlash] = useState<number | null>(null)
    const [notes, setNotes] = useState('')
    const [rejecting, setRejecting] = useState(false)
    const [busy, setBusy] = useState(false)
    const scanner = useRef<HTMLInputElement>(null)

    useEffect(() => {
        if (working) {
            scanner.current?.focus()
        }
    }, [working])

    const target = order.items.reduce((s, i) => s + qtyOf(i), 0)
    const verified = order.items.reduce((s, i) => s + pickedOf(i), 0)
    const allVerified = target > 0 && verified >= target

    function setPicked(item: OrderItemRow, value: number) {
        setState({ ...state, picked: { ...state.picked, [item.id]: Math.max(0, value) } })
    }

    function setQty(item: OrderItemRow, value: number) {
        setState({ ...state, qty: { ...state.qty, [item.id]: value }, picked: { ...state.picked, [item.id]: Math.min(state.picked[item.id] ?? 0, value) } })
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
            setFeedback({ kind: 'error', text: `El código ${code} no es de este pedido. Revisa el producto.` })

            return
        }

        const goal = qtyOf(item)
        const current = pickedOf(item)

        if (current >= goal) {
            beep('warn')
            setFeedback({ kind: 'warn', text: goal === 0 ? `${item.product}: esta línea no se atiende.` : `${item.product}: ya tienes las ${goal} unidades. No saques más.` })

            return
        }

        const next = Math.min(goal, current + times)
        setPicked(item, next)
        setFlash(item.id)
        setTimeout(() => setFlash((f) => (f === item.id ? null : f)), 900)
        beep('ok')
        setFeedback({ kind: 'ok', text: `${item.product}: ${next} de ${goal}${next === goal ? ' ✓ completo' : ''}` })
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
        const missing = target - verified
        const message = target === 0
            ? 'No se atiende ninguna unidad: el pedido quedará rechazado. ¿Continuar?'
            : `Se registrará la salida de ${target} unidad(es) para ${order.client}.${missing > 0 ? `\n\nOjo: ${missing} unidad(es) no se verificaron con el lector.` : ''}\n\n¿Confirmar?`

        if (window.confirm(message)) {
            send(`/orders/${order.id}/confirm`, { items: Object.fromEntries(order.items.map((i) => [i.id, qtyOf(i)])), notes }, true)
        }
    }

    return (
        <section className="space-y-3">
            {/* Encabezado del pedido */}
            <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-white/10 dark:bg-[#13222f]">
                <div className="flex flex-wrap items-start gap-3">
                    <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                            <h2 className="text-xl font-bold text-[#003a5c] dark:text-white">{order.client}</h2>
                            <span className={`rounded-md px-2.5 py-0.5 text-xs font-bold ${STATUS[order.status].className}`}>{STATUS[order.status].label}</span>
                        </div>
                        <p className="text-sm text-slate-500">
                            {order.number} · {order.client_province && `${order.client_province} · `}Representante {order.seller} · {when(order.created_at)}
                        </p>
                        {order.notes && <p className="mt-2 rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-900 dark:bg-amber-500/10 dark:text-amber-200">📝 {order.notes}</p>}
                    </div>
                    <div className="flex flex-wrap gap-2">
                        <Button variant="outline" onClick={() => window.print()} className="h-10 gap-1.5">
                            <Printer className="size-4" /> Hoja de picking
                        </Button>
                        {canProcess && order.status === 'pending' && (
                            <Button disabled={busy} onClick={() => send(`/orders/${order.id}/take`)} className="h-10 gap-1.5 bg-[#004f7d] px-5 font-semibold">
                                <Hand className="size-4" /> Tomar y preparar
                            </Button>
                        )}
                        {canProcess && order.status === 'taken' && (
                            <Button variant="ghost" disabled={busy} onClick={() => send(`/orders/${order.id}/release`)} className="h-10 gap-1.5 text-slate-600">
                                <Undo2 className="size-4" /> Devolver a la cola
                            </Button>
                        )}
                    </div>
                </div>
                {order.status === 'taken' && !mine && (
                    <p className="mt-3 rounded-lg bg-sky-50 px-3 py-2 text-sm text-sky-900 dark:bg-sky-500/10 dark:text-sky-200">Lo está preparando {order.taker}. Solo esa persona puede confirmarlo.</p>
                )}
            </div>

            {/* Lector */}
            {working && (
                <div className="rounded-2xl bg-gradient-to-br from-[#004f7d] to-[#00304d] p-4 text-white shadow-lg">
                    <div className="flex flex-wrap items-center gap-3">
                        <ScanBarcode className="size-8 shrink-0 text-[#b5e48c]" />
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
                            placeholder="Escanea cada producto al sacarlo del estante"
                            className="h-12 min-w-0 flex-1 rounded-xl bg-white/10 px-4 text-lg font-semibold text-white outline-none ring-2 ring-white/20 placeholder:text-base placeholder:font-normal placeholder:text-white/50 focus:ring-[#b5e48c]"
                        />
                        <div className="text-right">
                            <p className="text-3xl font-extrabold tabular-nums">{verified}<span className="text-lg text-white/50">/{target}</span></p>
                            <p className="text-[11px] uppercase tracking-wider text-white/60">verificadas</p>
                        </div>
                    </div>
                    <div className="mt-3 h-2 overflow-hidden rounded-full bg-white/15">
                        <div className="h-full rounded-full bg-[#7cc242] transition-all" style={{ width: `${target ? (verified / target) * 100 : 0}%` }} />
                    </div>
                    <p className={`mt-2 min-h-5 text-sm font-medium ${feedback?.kind === 'error' ? 'text-rose-300' : feedback?.kind === 'warn' ? 'text-amber-300' : 'text-[#b5e48c]'}`}>
                        {feedback?.text ?? 'Sin lector: usa el botón “Listo” de cada producto. Para varias unidades escribe 5*código.'}
                    </p>
                </div>
            )}

            {/* Productos */}
            <ul className="space-y-2">
                {order.items.map((item) => {
                    const goal = qtyOf(item)
                    const picked = pickedOf(item)
                    const stock = item.stock ?? 0
                    const complete = goal > 0 && picked >= goal
                    const plan = fefoPlan(item.lots ?? [], goal)

                    return (
                        <li
                            key={item.id}
                            className={`rounded-2xl border-2 bg-white p-3.5 transition-colors dark:bg-[#13222f] ${flash === item.id
                                ? 'border-[#7cc242] bg-[#f1fae9] dark:bg-[#7cc242]/10'
                                : complete ? 'border-emerald-200 dark:border-emerald-500/30' : goal === 0 ? 'border-rose-200 dark:border-rose-500/30' : 'border-transparent shadow-sm'}`}
                        >
                            <div className="flex flex-wrap items-start gap-3">
                                <span className={`flex size-9 shrink-0 items-center justify-center rounded-full text-sm font-bold ${complete
                                    ? 'bg-emerald-500 text-white'
                                    : goal === 0 ? 'bg-rose-100 text-rose-700 dark:bg-rose-500/20 dark:text-rose-300' : 'bg-slate-100 text-slate-600 dark:bg-white/10 dark:text-slate-300'}`}>
                                    {complete ? <Check className="size-5" /> : goal === 0 ? <XCircle className="size-5" /> : `${picked}/${goal}`}
                                </span>
                                <div className="min-w-0 flex-1">
                                    <p className="text-[15px] font-semibold leading-snug text-slate-900 dark:text-white">{item.product}</p>
                                    <p className="text-xs text-slate-500">{[item.code && `Cód. ${item.code}`, item.laboratory].filter(Boolean).join(' · ')}</p>
                                    <div className="mt-1.5 flex flex-wrap gap-x-4 gap-y-1 text-sm">
                                        <span>Pedido <b className="tabular-nums">{item.quantity}</b></span>
                                        <span className={stock < item.quantity ? 'font-semibold text-rose-700 dark:text-rose-300' : ''}>En almacén <b className="tabular-nums">{stock}</b></span>
                                        {!!item.reserved_others && <span className="text-amber-700 dark:text-amber-300">{item.reserved_others} separados en otros pedidos</span>}
                                    </div>
                                </div>

                                {working && (
                                    <div className="flex items-center gap-2">
                                        <div className="text-center">
                                            <QtyStepper value={goal} min={0} max={Math.min(item.quantity, stock)} onChange={(v) => setQty(item, v)} />
                                            <p className="mt-0.5 text-[10px] font-semibold uppercase tracking-wide text-slate-400">Atender</p>
                                        </div>
                                        {goal > 0 && !complete && (
                                            <Button variant="outline" onClick={() => setPicked(item, goal)} className="h-10 gap-1 border-emerald-300 text-emerald-700 dark:text-emerald-300" title="Marcar como sacado sin lector">
                                                <Check className="size-4" /> Listo
                                            </Button>
                                        )}
                                        {complete && (
                                            <Button variant="ghost" onClick={() => setPicked(item, 0)} className="h-10 px-2 text-slate-400" title="Volver a contar">
                                                <Undo2 className="size-4" />
                                            </Button>
                                        )}
                                    </div>
                                )}
                            </div>

                            {/* De qué lote sacar */}
                            <div className="mt-2.5 flex flex-wrap items-center gap-1.5 pl-12 text-xs">
                                {goal === 0 ? (
                                    <span className="font-semibold text-rose-700 dark:text-rose-300">{stock <= 0 ? 'No hay en almacén' : 'No se atiende'}</span>
                                ) : plan.length ? (
                                    <>
                                        <span className="font-semibold text-slate-500">Sacar de:</span>
                                        {plan.map((lot, idx) => {
                                            const exp = expiryInfo(lot.expires)

                                            return (
                                                <span key={lot.id} className={`rounded-lg px-2 py-1 font-medium ${exp.tone}`}>
                                                    {idx === 0 && '① '}Lote <b className="font-mono">{lot.number}</b> · {exp.label} · <b>{lot.take} u.</b>
                                                </span>
                                            )
                                        })}
                                    </>
                                ) : (
                                    <span className="text-amber-700">Sin lotes activos con stock</span>
                                )}
                                {goal > 0 && goal < item.quantity && (
                                    <span className="rounded-lg bg-rose-50 px-2 py-1 font-semibold text-rose-700 dark:bg-rose-500/10 dark:text-rose-300">Faltan {item.quantity - goal}</span>
                                )}
                            </div>
                        </li>
                    )
                })}
            </ul>

            {/* Cierre */}
            {working && (
                <div className="sticky bottom-3 space-y-2 rounded-2xl border border-slate-200 bg-white/95 p-3 shadow-xl backdrop-blur dark:border-white/10 dark:bg-[#13222f]/95">
                    <textarea
                        value={notes}
                        onChange={(e) => setNotes(e.target.value)}
                        rows={rejecting ? 2 : 1}
                        placeholder={rejecting ? 'Motivo del rechazo (obligatorio)' : 'Nota para el representante (opcional)'}
                        className="w-full resize-none rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm dark:border-white/15 dark:bg-[#0f1d29]"
                    />
                    <div className="flex flex-wrap items-center gap-2">
                        <p className="mr-auto flex items-center gap-1.5 text-sm text-slate-600 dark:text-slate-300">
                            {allVerified
                                ? <><CheckCircle2 className="size-4 text-emerald-600" /> Todo verificado</>
                                : <><AlertTriangle className="size-4 text-amber-500" /> {target - verified} unidad(es) sin verificar</>}
                        </p>
                        {rejecting ? (
                            <>
                                <Button variant="ghost" onClick={() => setRejecting(false)} className="h-11">Volver</Button>
                                <Button variant="destructive" disabled={busy || !notes.trim()} onClick={() => send(`/orders/${order.id}/reject`, { reason: notes }, true)} className="h-11">Rechazar pedido</Button>
                            </>
                        ) : (
                            <>
                                <Button variant="outline" onClick={() => setRejecting(true)} className="h-11 text-rose-700">Rechazar</Button>
                                <Button disabled={busy} onClick={confirm} className="h-11 gap-2 bg-[#4f9a1f] px-6 text-base font-semibold hover:bg-[#438a18]">
                                    <PackageCheck className="size-5" /> Confirmar y generar salida ({target} u.)
                                </Button>
                            </>
                        )}
                    </div>
                </div>
            )}

            <PickingSheet order={order} qtyOf={qtyOf} />
        </section>
    )
}

/** Hoja impresa para sacar el pedido del almacén (lote, vencimiento y casilla para marcar) */
function PickingSheet({ order, qtyOf }: { order: OrderRow; qtyOf: (i: OrderItemRow) => number }) {
    return (
        <div className="lafaryat-print-area hidden bg-white p-6 text-black print:block">
            <h1 className="text-xl font-bold">Hoja de picking · {order.number}</h1>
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
                                <td>{lot?.expires ? new Date(`${lot.expires}T00:00:00`).toLocaleDateString('es-PE') : '—'}</td>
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
        <section className="space-y-2 print:hidden">
            <h2 className="flex items-center gap-2 px-1 text-base font-semibold text-[#003a5c] dark:text-slate-100">
                <ClipboardList className="size-4" /> Atendidos recientemente
            </h2>
            <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white dark:border-white/10 dark:bg-[#13222f]">
                <table className="w-full text-sm">
                    <thead className="bg-[#f1f6fa] text-[11px] uppercase tracking-wide text-[#35546d] dark:bg-[#172a3a]">
                        <tr>
                            <th className="px-3 py-2 text-left">Pedido</th>
                            <th className="px-3 py-2 text-left">Cliente</th>
                            <th className="px-3 py-2 text-left">Estado</th>
                            <th className="px-3 py-2 text-right">Despachado</th>
                            <th className="px-3 py-2 text-left">Atendido</th>
                            <th className="px-3 py-2" />
                        </tr>
                    </thead>
                    <tbody className="divide-y dark:divide-white/5">
                        {done.map((o) => {
                            const given = o.items.reduce((s, i) => s + (i.confirmed_quantity ?? 0), 0)

                            return (
                                <tr key={o.id}>
                                    <td className="px-3 py-2 font-semibold text-[#003a5c] dark:text-slate-100">{o.number}</td>
                                    <td className="px-3 py-2">
                                        <p className="font-medium leading-snug">{o.client}</p>
                                        <p className="text-xs text-slate-500">{o.seller}{o.warehouse_notes && ` · ${o.warehouse_notes}`}</p>
                                    </td>
                                    <td className="px-3 py-2"><span className={`rounded-md px-2 py-0.5 text-xs font-bold ${STATUS[o.status].className}`}>{STATUS[o.status].label}</span></td>
                                    <td className="px-3 py-2 text-right tabular-nums">
                                        <b className={given < units(o) ? 'text-rose-700 dark:text-rose-300' : 'text-emerald-700 dark:text-emerald-300'}>{given}</b>
                                        <span className="text-slate-500">/{units(o)} u.</span>
                                        <p className="text-xs text-slate-400">{money(o.total)}</p>
                                    </td>
                                    <td className="px-3 py-2 text-slate-600">{when(o.processed_at)}{o.taker && <span className="block text-xs text-slate-400">{o.taker}</span>}</td>
                                    <td className="whitespace-nowrap px-3 py-2 text-right">
                                        <button type="button" onClick={() => copy(o)} className="rounded-lg px-2 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-white/5" title="Copiar resumen para WhatsApp">
                                            <Copy className="mr-1 inline size-3.5" />{copied === o.id ? '¡Copiado!' : 'WhatsApp'}
                                        </button>
                                        {o.departure_id && (
                                            <Link href={`/departures/${o.departure_id}`} className="rounded-lg px-2 py-1.5 text-xs font-semibold text-[#004f7d] hover:bg-[#004f7d]/8 dark:text-sky-300">Ver salida</Link>
                                        )}
                                    </td>
                                </tr>
                            )
                        })}
                    </tbody>
                </table>
            </div>
        </section>
    )
}
