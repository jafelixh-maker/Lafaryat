import { Head, router } from '@inertiajs/react'
import { Check, ChevronDown, ChevronRight, Copy, MessageSquareText, RotateCcw, Search, X } from 'lucide-react'
import { Fragment, useEffect, useMemo, useRef, useState } from 'react'
import { ClientPicker } from '@/components/client-picker'
import type { ClientOption } from '@/components/client-picker'
import { Field, Notice, Panel, cellInputClass, fieldClass, tdClass, thClass } from '@/components/doc-form'
import { Button } from '@/components/ui/button'
import { useCan } from '@/hooks/use-can'
import type { PageProps } from '@/types'
import { MessageOrder } from './components/MessageOrder'
import { money, orderSummaryText, STATUS, stockTone, when } from './shared'
import type { OrderRow, OrderStatus } from './shared'

interface CatalogProduct {
    id: number
    name: string
    code: string | null
    detail: string
    laboratory_id: number
    laboratory: string | null
    category_id: number
    category: string | null
    price: number
    stock: number
    available: number
}

interface Props extends PageProps {
    products: CatalogProduct[]
    clients: ClientOption[]
    orders: OrderRow[]
}

/** Borrador del pedido: se guarda en el equipo para no perderlo si se cierra la página */
interface Draft {
    clientId: number | null
    notes: string
    lines: { id: number; qty: number }[]
}

const DRAFT_KEY = 'lafaryat-order-draft'
const EMPTY: Draft = { clientId: null, notes: '', lines: [] }

const normalize = (text: string) => text.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()

function loadDraft(): Draft {
    try {
        const saved = JSON.parse(localStorage.getItem(DRAFT_KEY) ?? 'null')

        if (saved && Array.isArray(saved.lines)) {
            return { ...EMPTY, ...saved }
        }

        // Carrito de la versión anterior: { productId: cantidad }
        const old = JSON.parse(localStorage.getItem('lafaryat-order-cart') ?? '{}') as Record<string, number>

        return { ...EMPTY, lines: Object.entries(old).map(([id, qty]) => ({ id: Number(id), qty })) }
    } catch {
        return EMPTY
    }
}

export default function OrdersIndex({ products, clients, orders }: Props) {
    const can = useCan()
    const canCreate = can('orders.create')
    const [tab, setTab] = useState<'new' | 'mine'>(canCreate ? 'new' : 'mine')
    const [draft, setDraft] = useState<Draft>(loadDraft)
    const [messageOpen, setMessageOpen] = useState(false)
    const [errors, setErrors] = useState<Record<string, string>>({})
    const [sending, setSending] = useState(false)
    const search = useRef<HTMLInputElement>(null)

    useEffect(() => {
        localStorage.setItem(DRAFT_KEY, JSON.stringify(draft))
        localStorage.removeItem('lafaryat-order-cart')
    }, [draft])

    const byId = useMemo(() => new Map(products.map((p) => [p.id, p])), [products])
    const client = clients.find((c) => c.id === draft.clientId) ?? null

    const lines = draft.lines
        .map((l) => ({ product: byId.get(l.id), qty: l.qty }))
        .filter((l): l is { product: CatalogProduct; qty: number } => !!l.product)
    const units = lines.reduce((s, l) => s + l.qty, 0)
    const total = lines.reduce((s, l) => s + l.qty * l.product.price, 0)

    function add(product: CatalogProduct, qty = 1) {
        setErrors({})
        setDraft((d) => {
            const found = d.lines.find((l) => l.id === product.id)
            const next = found
                ? d.lines.map((l) => (l.id === product.id ? { ...l, qty: Math.min(product.available, l.qty + qty) } : l))
                : [...d.lines, { id: product.id, qty: Math.min(product.available, qty) }]

            return { ...d, lines: next }
        })
    }

    const setQty = (id: number, qty: number) => setDraft((d) => ({ ...d, lines: d.lines.map((l) => (l.id === id ? { ...l, qty } : l)) }))
    const remove = (id: number) => setDraft((d) => ({ ...d, lines: d.lines.filter((l) => l.id !== id) }))

    function repeat(order: OrderRow) {
        order.items.forEach((i) => {
            const product = byId.get(i.product_id)

            if (product && product.available > 0) {
                add(product, i.quantity)
            }
        })
        setTab('new')
        window.scrollTo({ top: 0 })
    }

    const problems = [
        !client && 'Elige el cliente.',
        lines.length === 0 && 'Agrega al menos un producto.',
        ...lines.filter((l) => l.qty <= 0).map((l) => `${l.product.name}: indica la cantidad.`),
        ...lines.filter((l) => l.qty > l.product.available).map((l) => `${l.product.name}: solo hay ${l.product.available} disponibles.`),
    ].filter(Boolean) as string[]

    function send() {
        if (problems.length) {
            setErrors({ form: problems[0] })

            return
        }

        setSending(true)
        router.post('/orders', {
            client_id: draft.clientId,
            notes: draft.notes,
            items: lines.map((l) => ({ product_id: l.product.id, quantity: l.qty })),
        }, {
            preserveScroll: true,
            onSuccess: (page) => {
                // Si el servidor rechazó por stock llega como aviso y el pedido se conserva
                if (!(page.props as { flash?: { error?: string } }).flash?.error) {
                    setDraft(EMPTY)
                    setTab('mine')
                }
            },
            onError: (e) => setErrors(e as Record<string, string>),
            onFinish: () => setSending(false),
        })
    }

    const openCount = orders.filter((o) => o.status === 'pending' || o.status === 'taken').length
    const serverError = Object.entries(errors).find(([k]) => k !== 'form')?.[1]

    return (
        <>
            <Head title="Pedidos" />
            <div className="lafaryat-page">
                <div className="lafaryat-page-header">
                    <div>
                        <h1>Pedidos</h1>
                        <p>Arma la lista de productos que necesita el cliente y envíala a almacén como un solo pedido.</p>
                    </div>
                </div>

                <nav className="inline-flex w-fit gap-1 rounded-lg bg-[#004f7d]/8 p-1 dark:bg-white/5">
                    {canCreate && (
                        <TabButton active={tab === 'new'} onClick={() => setTab('new')}>
                            Nuevo pedido {lines.length > 0 && <span className="ml-1.5 rounded-full bg-[#7cc242] px-1.5 text-xs font-semibold text-white">{lines.length}</span>}
                        </TabButton>
                    )}
                    <TabButton active={tab === 'mine'} onClick={() => setTab('mine')}>
                        Mis pedidos {openCount > 0 && <span className="ml-1.5 rounded-full bg-amber-400 px-1.5 text-xs font-semibold text-amber-950">{openCount}</span>}
                    </TabButton>
                </nav>

                {tab === 'new' ? (
                    <>
                        <Panel title={<StepTitle n={1} done={!!client}>Cliente</StepTitle>}>
                            <div className="grid gap-3 p-4 md:grid-cols-2">
                                <ClientPicker
                                    clients={clients}
                                    selected={client}
                                    onSelect={(c) => {
                                        setDraft((d) => ({ ...d, clientId: c?.id ?? null }))
                                        setErrors({})

                                        if (c) {
                                            setTimeout(() => search.current?.focus(), 50)
                                        }
                                    }}
                                />
                                <Field label="Nota para almacén">
                                    <input value={draft.notes} onChange={(e) => setDraft((d) => ({ ...d, notes: e.target.value }))} placeholder="Opcional" maxLength={500} className={fieldClass} />
                                </Field>
                            </div>
                        </Panel>

                        <Panel
                            title={<StepTitle n={2} done={lines.length > 0}>Productos{lines.length > 0 && <span className="ml-2 font-normal text-slate-500">({lines.length})</span>}</StepTitle>}
                            actions={(
                                <Button type="button" variant="outline" size="sm" onClick={() => setMessageOpen(true)} className="gap-1.5 border-[#25a244]/40 text-[#1d7a33] hover:bg-[#e9f7e4] hover:text-[#1d7a33] dark:text-[#9be28a]">
                                    <MessageSquareText className="size-4" /> Pegar mensaje de WhatsApp
                                </Button>
                            )}
                        >
                            <div className="p-4 pb-3">
                                <CatalogSearch ref={search} products={products} onPick={(p) => add(p)} />
                            </div>
                            <div className="overflow-x-auto">
                                <table className="w-full min-w-[760px] text-sm">
                                    <thead>
                                        <tr>
                                            <th className={`${thClass} w-10 text-center`}>N°</th>
                                            <th className={`${thClass} w-20`}>Código</th>
                                            <th className={thClass}>Producto</th>
                                            <th className={`${thClass} w-24 text-right`}>Disponible</th>
                                            <th className={`${thClass} w-24 text-right`}>Cantidad</th>
                                            <th className={`${thClass} w-24 text-right`}>P. ref.</th>
                                            <th className={`${thClass} w-28 text-right`}>Importe</th>
                                            <th className={`${thClass} w-10`} />
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {lines.length === 0 && (
                                            <tr>
                                                <td colSpan={8} className="px-4 py-8 text-center text-sm text-slate-500">
                                                    Aún no hay productos en el pedido.
                                                </td>
                                            </tr>
                                        )}
                                        {lines.map(({ product, qty }, i) => {
                                            const over = qty > product.available

                                            return (
                                                <tr key={product.id} className={over ? 'bg-rose-50 dark:bg-rose-500/10' : ''}>
                                                    <td className={`${tdClass} text-center text-slate-500`}>{i + 1}</td>
                                                    <td className={`${tdClass} font-mono text-xs text-slate-600`}>{product.code}</td>
                                                    <td className={tdClass}>
                                                        <span className="block leading-snug text-slate-900 dark:text-white">{product.name}</span>
                                                        <span className="block text-xs text-slate-500">{product.laboratory}</span>
                                                    </td>
                                                    <td className={`${tdClass} text-right`}>
                                                        <span className={`inline-block min-w-10 rounded-full px-2 py-0.5 text-center text-xs font-semibold tabular-nums ${stockTone(product.available, qty)}`}>{product.available}</span>
                                                    </td>
                                                    <td className={tdClass}>
                                                        <input
                                                            type="number"
                                                            min={1}
                                                            max={product.available}
                                                            value={qty || ''}
                                                            onChange={(e) => setQty(product.id, Math.max(0, parseInt(e.target.value) || 0))}
                                                            className={`${cellInputClass} text-right font-semibold ${over ? 'border-rose-400' : ''}`}
                                                        />
                                                    </td>
                                                    <td className={`${tdClass} text-right tabular-nums text-slate-600`}>{money(product.price)}</td>
                                                    <td className={`${tdClass} text-right tabular-nums`}>{money(qty * product.price)}</td>
                                                    <td className={`${tdClass} text-center`}>
                                                        <button type="button" onClick={() => remove(product.id)} className="rounded p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600" title="Quitar de la lista">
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
                                                <td colSpan={4} className="px-2 py-2 text-right text-slate-600">Total</td>
                                                <td className="px-2 py-2 text-right tabular-nums">{units}</td>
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

                        <div className="sticky bottom-3 z-10 flex flex-wrap items-center gap-x-6 gap-y-2 rounded-lg bg-[#004f7d] px-4 py-3 text-white shadow-lg shadow-[#004f7d]/20">
                            <div className="min-w-0 text-sm">
                                <p className="truncate font-semibold">{client ? client.name : 'Sin cliente'}</p>
                                <p className="text-xs text-white/75">
                                    {lines.length} productos · {units} unidades · {money(total)}
                                </p>
                            </div>
                            <div className="ml-auto flex items-center gap-2">
                                {lines.length > 0 && (
                                    <button
                                        type="button"
                                        onClick={() => window.confirm('¿Vaciar la lista del pedido?') && setDraft((d) => ({ ...d, lines: [] }))}
                                        className="rounded-md px-3 py-2 text-sm text-white/80 hover:bg-white/10 hover:text-white"
                                    >
                                        Vaciar
                                    </button>
                                )}
                                <button
                                    type="button"
                                    disabled={sending}
                                    onClick={send}
                                    className="rounded-md bg-[#7cc242] px-5 py-2 text-sm font-semibold text-[#0b2a12] hover:bg-[#8fd156] disabled:opacity-60"
                                >
                                    {sending ? 'Enviando…' : 'Enviar a almacén'}
                                </button>
                            </div>
                        </div>
                    </>
                ) : (
                    <MyOrders orders={orders} canCancel={can('orders.cancel')} onRepeat={canCreate ? repeat : undefined} />
                )}
            </div>

            <MessageOrder
                open={messageOpen}
                onOpenChange={setMessageOpen}
                catalog={products}
                clients={clients}
                onApply={(picked, detected) => {
                    picked.forEach(({ product, quantity }) => add(product, quantity))

                    if (detected && !draft.clientId) {
                        setDraft((d) => ({ ...d, clientId: detected.id }))
                    }
                }}
            />
        </>
    )
}

function TabButton({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
    return (
        <button
            type="button"
            onClick={onClick}
            className={`flex items-center rounded-md px-4 py-1.5 text-sm font-medium ${active ? 'bg-white text-[#004f7d] shadow-sm dark:bg-[#13222f] dark:text-sky-300' : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'}`}
        >
            {children}
        </button>
    )
}

/** Título de panel con su número de paso; en verde cuando ya está listo */
function StepTitle({ n, done, children }: { n: number; done: boolean; children: React.ReactNode }) {
    return (
        <span className="flex items-center gap-2">
            <span className={`flex size-6 items-center justify-center rounded-full text-xs font-bold text-white ${done ? 'bg-[#7cc242]' : 'bg-[#004f7d]'}`}>
                {done ? <Check className="size-3.5" strokeWidth={3} /> : n}
            </span>
            {children}
        </span>
    )
}

/** Buscador sobre el catálogo ya cargado: nombre, código, código de barras o laboratorio. Enter agrega. */
const CatalogSearch = ({ ref, products, onPick }: { ref: React.Ref<HTMLInputElement>; products: CatalogProduct[]; onPick: (p: CatalogProduct) => void }) => {
    const [query, setQuery] = useState('')
    const [open, setOpen] = useState(false)
    const [active, setActive] = useState(0)
    const [notice, setNotice] = useState<string | null>(null)

    const matches = useMemo(() => {
        const q = normalize(query.trim())

        if (q.length < 2) {
            return []
        }

        const words = q.split(/\s+/)

        return products
            .filter((p) => {
                const text = normalize(`${p.name} ${p.code ?? ''} ${p.detail} ${p.laboratory ?? ''}`)

                return words.every((w) => text.includes(w))
            })
            .slice(0, 30)
    }, [products, query])

    function pick(p: CatalogProduct | undefined) {
        if (!p) {
            return
        }

        if (p.available <= 0) {
            setNotice(`${p.name} no tiene stock disponible.`)

            return
        }

        onPick(p)
        setQuery('')
        setNotice(null)
        setActive(0)
    }

    function onEnter() {
        const code = query.trim().toUpperCase()
        const exact = products.find((p) => p.detail.toUpperCase() === code || (p.code ?? '').toUpperCase() === code.padStart(5, '0'))

        pick(exact ?? matches[active])
    }

    return (
        <div className="relative">
            <div className="flex items-center gap-2 rounded-md border border-slate-300 bg-white px-3 focus-within:border-[#004f7d] focus-within:ring-1 focus-within:ring-[#004f7d] dark:border-white/15 dark:bg-[#0f1d29]">
                <Search className="size-4 shrink-0 text-slate-400" />
                <input
                    ref={ref}
                    value={query}
                    onChange={(e) => {
                        setQuery(e.target.value)
                        setOpen(true)
                        setActive(0)
                        setNotice(null)
                    }}
                    onFocus={() => setOpen(true)}
                    onBlur={() => setTimeout(() => setOpen(false), 150)}
                    onKeyDown={(e) => {
                        if (e.key === 'ArrowDown') {
                            e.preventDefault()
                            setActive((a) => Math.min(a + 1, matches.length - 1))
                        } else if (e.key === 'ArrowUp') {
                            e.preventDefault()
                            setActive((a) => Math.max(a - 1, 0))
                        } else if (e.key === 'Enter') {
                            e.preventDefault()
                            onEnter()
                        } else if (e.key === 'Escape') {
                            setOpen(false)
                        }
                    }}
                    placeholder="Buscar producto"
                    className="h-10 min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-slate-400"
                />
            </div>
            {notice && <p className="mt-1 text-sm text-rose-600">{notice}</p>}
            {open && matches.length > 0 && (
                <div className="absolute inset-x-0 top-full z-40 mt-1 max-h-80 overflow-y-auto rounded-md border border-slate-300 bg-white shadow-lg dark:border-white/10 dark:bg-[#13222f]">
                    {matches.map((p, i) => (
                        <button
                            key={p.id}
                            type="button"
                            onMouseDown={(e) => e.preventDefault()}
                            onMouseEnter={() => setActive(i)}
                            onClick={() => pick(p)}
                            className={`flex w-full items-center gap-3 border-b border-slate-100 px-3 py-2 text-left last:border-0 dark:border-white/5 ${active === i ? 'bg-slate-100 dark:bg-white/8' : ''} ${p.available <= 0 ? 'opacity-50' : ''}`}
                        >
                            <span className="w-14 shrink-0 font-mono text-xs text-slate-500">{p.code}</span>
                            <span className="min-w-0 flex-1">
                                <span className="block truncate text-sm text-slate-900 dark:text-slate-100">{p.name}</span>
                                <span className="block truncate text-xs text-slate-500">{p.laboratory}</span>
                            </span>
                            <span className={`shrink-0 text-sm tabular-nums ${p.available <= 0 ? 'text-rose-600' : 'text-slate-700 dark:text-slate-300'}`}>
                                {p.available > 0 ? `Disp. ${p.available}` : 'Sin stock'}
                            </span>
                        </button>
                    ))}
                </div>
            )}
            {open && query.trim().length >= 2 && matches.length === 0 && (
                <div className="absolute inset-x-0 top-full z-40 mt-1 rounded-md border border-slate-300 bg-white p-3 text-sm text-slate-500 shadow-lg dark:border-white/10 dark:bg-[#13222f]">
                    No hay productos con "{query.trim()}".
                </div>
            )}
        </div>
    )
}

function MyOrders({ orders, canCancel, onRepeat }: { orders: OrderRow[]; canCancel: boolean; onRepeat?: (order: OrderRow) => void }) {
    const [expanded, setExpanded] = useState<number | null>(null)
    const [copied, setCopied] = useState<number | null>(null)

    async function copy(order: OrderRow) {
        try {
            await navigator.clipboard.writeText(orderSummaryText(order))
            setCopied(order.id)
            setTimeout(() => setCopied(null), 2000)
        } catch {
            window.prompt('Copia el resumen:', orderSummaryText(order))
        }
    }

    const [filter, setFilter] = useState<'all' | 'open' | OrderStatus>('all')

    if (orders.length === 0) {
        return <Notice tone="info">Todavía no tienes pedidos.</Notice>
    }

    const isOpenOrder = (o: OrderRow) => o.status === 'pending' || o.status === 'taken'
    const chips: { key: 'all' | 'open' | OrderStatus; label: string; count: number; tone: string }[] = [
        { key: 'all', label: 'Todos', count: orders.length, tone: 'bg-[#004f7d] text-white' },
        { key: 'open', label: 'En curso', count: orders.filter(isOpenOrder).length, tone: 'bg-amber-400 text-amber-950' },
        { key: 'confirmed', label: 'Completos', count: orders.filter((o) => o.status === 'confirmed').length, tone: 'bg-emerald-500 text-white' },
        { key: 'partial', label: 'Incompletos', count: orders.filter((o) => o.status === 'partial').length, tone: 'bg-orange-500 text-white' },
        { key: 'rejected', label: 'Rechazados', count: orders.filter((o) => o.status === 'rejected').length, tone: 'bg-rose-500 text-white' },
    ]
    const shown = orders.filter((o) => filter === 'all' || (filter === 'open' ? isOpenOrder(o) : o.status === filter))

    return (
        <Panel>
            <div className="flex flex-wrap gap-2 border-b border-slate-200 p-3 dark:border-white/10">
                {chips.filter((c) => c.key === 'all' || c.count > 0).map((c) => (
                    <button
                        key={c.key}
                        type="button"
                        onClick={() => setFilter(c.key)}
                        className={`flex items-center gap-2 rounded-full border px-3 py-1 text-sm ${filter === c.key ? 'border-[#004f7d] bg-[#004f7d]/5 font-semibold text-[#004f7d] dark:border-sky-300 dark:text-sky-300' : 'border-slate-200 text-slate-600 hover:border-slate-300 dark:border-white/10 dark:text-slate-300'}`}
                    >
                        {c.label}
                        <span className={`rounded-full px-1.5 text-xs font-semibold ${c.tone}`}>{c.count}</span>
                    </button>
                ))}
            </div>
            <div className="overflow-x-auto">
                <table className="w-full min-w-[760px] text-sm">
                    <thead>
                        <tr>
                            <th className={`${thClass} w-8`} />
                            <th className={thClass}>Pedido</th>
                            <th className={thClass}>Fecha</th>
                            <th className={thClass}>Cliente</th>
                            <th className={thClass}>Estado</th>
                            <th className={`${thClass} text-right`}>Despachado</th>
                            <th className={`${thClass} text-right`}>Total</th>
                            <th className={thClass} />
                        </tr>
                    </thead>
                    <tbody>
                        {shown.map((o) => {
                            const asked = o.items.reduce((s, i) => s + i.quantity, 0)
                            const processed = o.items.some((i) => i.confirmed_quantity !== null)
                            const given = o.items.reduce((s, i) => s + (i.confirmed_quantity ?? 0), 0)
                            const isOpen = expanded === o.id

                            return (
                                <Fragment key={o.id}>
                                    <tr className={`cursor-pointer hover:bg-slate-50 dark:hover:bg-white/5 ${isOpen ? 'bg-slate-50 dark:bg-white/5' : ''}`} onClick={() => setExpanded(isOpen ? null : o.id)}>
                                        <td className={`${tdClass} border-l-4 text-slate-400 ${STATUS[o.status].accent}`}>{isOpen ? <ChevronDown className="size-4" /> : <ChevronRight className="size-4" />}</td>
                                        <td className={`${tdClass} font-semibold`}>{o.number}</td>
                                        <td className={`${tdClass} text-slate-600`}>{when(o.created_at)}</td>
                                        <td className={tdClass}>{o.client}</td>
                                        <td className={tdClass}><span className={`rounded px-2 py-0.5 text-xs font-semibold ${STATUS[o.status].className}`}>{STATUS[o.status].label}</span></td>
                                        <td className={`${tdClass} text-right`}>
                                            {processed ? (
                                                <span className="inline-flex items-center gap-2">
                                                    <span className="h-1.5 w-16 overflow-hidden rounded-full bg-slate-200 dark:bg-white/10">
                                                        <span className={`block h-full ${STATUS[o.status].bar}`} style={{ width: `${asked ? Math.round((given / asked) * 100) : 0}%` }} />
                                                    </span>
                                                    <span className="tabular-nums">{given} / {asked}</span>
                                                </span>
                                            ) : (
                                                <span className="tabular-nums text-slate-500">{asked} unid.</span>
                                            )}
                                        </td>
                                        <td className={`${tdClass} text-right tabular-nums`}>{money(o.total)}</td>
                                        <td className={`${tdClass} whitespace-nowrap text-right`} onClick={(e) => e.stopPropagation()}>
                                            <button type="button" onClick={() => copy(o)} className="rounded px-2 py-1 text-xs text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-white/5" title="Copiar resumen para WhatsApp">
                                                <Copy className="mr-1 inline size-3.5" />{copied === o.id ? 'Copiado' : 'Copiar'}
                                            </button>
                                            {onRepeat && (
                                                <button type="button" onClick={() => onRepeat(o)} className="rounded px-2 py-1 text-xs text-[#004f7d] hover:bg-slate-100 dark:text-sky-300 dark:hover:bg-white/5" title="Cargar estos productos en un pedido nuevo">
                                                    <RotateCcw className="mr-1 inline size-3.5" />Repetir
                                                </button>
                                            )}
                                            {canCancel && o.status === 'pending' && (
                                                <button
                                                    type="button"
                                                    onClick={() => window.confirm(`¿Anular el pedido ${o.number}?`) && router.patch(`/orders/${o.id}/cancel`, {}, { preserveScroll: true })}
                                                    className="rounded px-2 py-1 text-xs text-rose-700 hover:bg-rose-50"
                                                >
                                                    Anular
                                                </button>
                                            )}
                                        </td>
                                    </tr>
                                    {isOpen && (
                                        <tr>
                                            <td className={`border-l-4 bg-slate-50 dark:bg-white/5 ${STATUS[o.status].accent}`} />
                                            <td colSpan={7} className="border-b border-slate-200 bg-slate-50 pb-3 pt-1 pr-3 dark:border-white/10 dark:bg-white/5">
                                                <table className="w-full text-sm">
                                                    <thead>
                                                        <tr className="text-xs text-slate-500">
                                                            <th className="py-1 text-left font-medium">Producto</th>
                                                            <th className="py-1 text-left font-medium">Laboratorio</th>
                                                            <th className="py-1 text-right font-medium">Pedido</th>
                                                            <th className="py-1 text-right font-medium">Despachado</th>
                                                        </tr>
                                                    </thead>
                                                    <tbody>
                                                        {o.items.map((i) => {
                                                            const short = i.confirmed_quantity !== null && i.confirmed_quantity < i.quantity

                                                            return (
                                                                <tr key={i.id} className="border-t border-slate-100 dark:border-white/5">
                                                                    <td className="py-1">{i.product}</td>
                                                                    <td className="py-1 text-slate-500">{i.laboratory}</td>
                                                                    <td className="py-1 text-right tabular-nums">{i.quantity}</td>
                                                                    <td className={`py-1 text-right tabular-nums ${short ? 'font-semibold text-rose-700 dark:text-rose-300' : ''}`}>
                                                                        {i.confirmed_quantity === null ? '—' : i.confirmed_quantity === 0 ? 'No despachado' : i.confirmed_quantity}
                                                                    </td>
                                                                </tr>
                                                            )
                                                        })}
                                                    </tbody>
                                                </table>
                                                {o.notes && <p className="mt-2 text-xs text-slate-500">Tu nota: {o.notes}</p>}
                                                {o.warehouse_notes && <p className="mt-1 text-xs text-slate-700 dark:text-slate-300">Almacén: {o.warehouse_notes}</p>}
                                                {o.taker && <p className="mt-1 text-xs text-slate-500">Atendió: {o.taker}{o.processed_at && ` · ${when(o.processed_at)}`}</p>}
                                            </td>
                                        </tr>
                                    )}
                                </Fragment>
                            )
                        })}
                    </tbody>
                </table>
            </div>
        </Panel>
    )
}
