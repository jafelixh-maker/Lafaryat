import { Head, router } from '@inertiajs/react'
import { Copy, MessageSquareText, Minus, Plus, RotateCcw, Search, ShoppingCart, Trash2, X } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { useCan } from '@/hooks/use-can'
import type { PageProps } from '@/types'
import { MessageOrder } from './components/MessageOrder'
import { money, orderSummaryText, STATUS, when } from './shared'
import type { OrderRow } from './shared'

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

interface Option {
    id: number
    name: string
}

interface ClientOption extends Option {
    document: string | null
    province: string | null
}

interface Props extends PageProps {
    products: CatalogProduct[]
    laboratories: Option[]
    categories: Option[]
    clients: ClientOption[]
    orders: OrderRow[]
}

const CART_KEY = 'lafaryat-order-cart'

function normalize(text: string) {
    return text.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
}

/** Botones − cantidad + grandes, cómodos para el dedo */
function Stepper({ value, max, onChange }: { value: number; max: number; onChange: (n: number) => void }) {
    return (
        <div className="flex items-center overflow-hidden rounded-lg border border-[#004f7d]/20 bg-white dark:bg-[#0d1822]">
            <button type="button" aria-label="Quitar uno" onClick={() => onChange(Math.max(0, value - 1))} className="flex size-11 items-center justify-center text-[#004f7d] active:bg-[#004f7d]/10 dark:text-sky-300">
                <Minus className="size-5" />
            </button>
            <input
                inputMode="numeric"
                value={value}
                onChange={(e) => onChange(Math.min(max, Math.max(0, parseInt(e.target.value.replace(/\D/g, '')) || 0)))}
                className="h-11 w-12 border-x border-[#004f7d]/15 bg-transparent text-center text-base font-bold tabular-nums outline-none"
                aria-label="Cantidad"
            />
            <button type="button" aria-label="Agregar uno" disabled={value >= max} onClick={() => onChange(Math.min(max, value + 1))} className="flex size-11 items-center justify-center text-[#004f7d] active:bg-[#004f7d]/10 disabled:opacity-30 dark:text-sky-300">
                <Plus className="size-5" />
            </button>
        </div>
    )
}

export default function OrdersIndex({ products, laboratories, categories, clients, orders }: Props) {
    const can = useCan()
    const canCreate = can('orders.create')
    const [tab, setTab] = useState<'new' | 'mine'>(canCreate ? 'new' : 'mine')
    const [search, setSearch] = useState('')
    const [lab, setLab] = useState('')
    const [category, setCategory] = useState('')
    const [onlyStock, setOnlyStock] = useState(true)
    const [cart, setCart] = useState<Record<number, number>>(() => {
        try {
            return JSON.parse(localStorage.getItem(CART_KEY) ?? '{}')
        } catch {
            return {}
        }
    })
    const [reviewOpen, setReviewOpen] = useState(false)
    const [messageOpen, setMessageOpen] = useState(false)
    const [presetClient, setPresetClient] = useState<number | null>(null)

    // El carrito se guarda en el equipo para no perderlo si se cierra la página
    useEffect(() => {
        localStorage.setItem(CART_KEY, JSON.stringify(cart))
    }, [cart])

    const byId = useMemo(() => new Map(products.map((p) => [p.id, p])), [products])

    const visible = useMemo(() => {
        const q = normalize(search.trim())

        return products.filter((p) => {
            if (lab && String(p.laboratory_id) !== lab) {
                return false
            }

            if (category && String(p.category_id) !== category) {
                return false
            }

            if (onlyStock && p.available <= 0 && !cart[p.id]) {
                return false
            }

            return !q || normalize(`${p.name} ${p.code ?? ''} ${p.laboratory ?? ''} ${p.detail}`).includes(q)
        })
    }, [products, search, lab, category, onlyStock, cart])

    const lines = Object.entries(cart)
        .map(([id, qty]) => ({ product: byId.get(Number(id)), qty }))
        .filter((l): l is { product: CatalogProduct; qty: number } => !!l.product && l.qty > 0)
    const units = lines.reduce((s, l) => s + l.qty, 0)
    const total = lines.reduce((s, l) => s + l.qty * l.product.price, 0)

    function setQty(id: number, qty: number) {
        setCart((c) => {
            const next = { ...c }

            if (qty <= 0) {
                delete next[id]
            } else {
                next[id] = qty
            }

            return next
        })
    }

    function repeat(order: OrderRow) {
        setCart((c) => {
            const next = { ...c }
            order.items.forEach((i) => {
                const product = byId.get(i.product_id)

                if (product && product.available > 0) {
                    next[i.product_id] = Math.min(product.available, (next[i.product_id] ?? 0) + i.quantity)
                }
            })

            return next
        })
        setTab('new')
        window.scrollTo({ top: 0 })
    }

    const pendingCount = orders.filter((o) => o.status === 'pending' || o.status === 'taken').length

    return (
        <>
            <Head title="Pedidos" />
            <div className="lafaryat-page pb-28">
                <div className="lafaryat-page-header">
                    <div>
                        <h1>Pedidos</h1>
                        <p>Separa productos de cualquier laboratorio; almacén los confirma según su stock.</p>
                    </div>
                </div>

                {/* Pestañas */}
                <div className="grid grid-cols-2 gap-1 rounded-xl border border-[#004f7d]/15 bg-white p-1 sm:w-96 dark:bg-[#13222f]">
                    {canCreate && (
                        <button type="button" onClick={() => setTab('new')} className={`rounded-lg py-2.5 text-sm font-semibold ${tab === 'new' ? 'bg-[#004f7d] text-white' : 'text-slate-600 dark:text-slate-300'}`}>
                            Nuevo pedido
                        </button>
                    )}
                    <button type="button" onClick={() => setTab('mine')} className={`rounded-lg py-2.5 text-sm font-semibold ${tab === 'mine' ? 'bg-[#004f7d] text-white' : 'text-slate-600 dark:text-slate-300'} ${canCreate ? '' : 'col-span-2'}`}>
                        Mis pedidos {pendingCount > 0 && <span className="ml-1 rounded-full bg-amber-400 px-1.5 text-xs text-slate-900">{pendingCount}</span>}
                    </button>
                </div>

                {tab === 'new' ? (
                    <>
                        {/* Pedido por mensaje */}
                        <button
                            type="button"
                            onClick={() => setMessageOpen(true)}
                            className="flex w-full items-center gap-3 rounded-2xl border-2 border-dashed border-[#25a244]/40 bg-[#f3fbf0] px-4 py-3 text-left transition-colors hover:border-[#25a244] dark:bg-[#25a244]/10"
                        >
                            <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-[#25a244] text-white"><MessageSquareText className="size-6" /></span>
                            <span className="min-w-0 flex-1">
                                <span className="block text-base font-semibold text-slate-900 dark:text-white">¿Te llegó el pedido por WhatsApp?</span>
                                <span className="block text-sm text-slate-600 dark:text-slate-300">Pega el mensaje y lo convertimos en pedido: productos, cantidades y cliente.</span>
                            </span>
                            <span className="hidden rounded-lg bg-[#25a244] px-4 py-2 text-sm font-semibold text-white sm:block">Pegar mensaje</span>
                        </button>

                        {/* Filtros */}
                        <div className="space-y-2">
                            <div className="relative">
                                <Search className="absolute left-3 top-1/2 size-5 -translate-y-1/2 text-slate-400" />
                                <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Buscar producto, código o laboratorio" className="h-12 bg-white pl-10 text-base dark:bg-[#13222f]" />
                            </div>
                            <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap">
                                <select value={lab} onChange={(e) => setLab(e.target.value)} className="h-11 rounded-md border border-input bg-white px-3 text-sm sm:w-56 dark:bg-[#13222f]">
                                    <option value="">Todos los laboratorios</option>
                                    {laboratories.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}
                                </select>
                                <select value={category} onChange={(e) => setCategory(e.target.value)} className="h-11 rounded-md border border-input bg-white px-3 text-sm sm:w-56 dark:bg-[#13222f]">
                                    <option value="">Todas las categorías</option>
                                    {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                                </select>
                                <label className="col-span-2 flex h-11 items-center gap-2 rounded-md border border-input bg-white px-3 text-sm sm:col-span-1 dark:bg-[#13222f]">
                                    <input type="checkbox" checked={onlyStock} onChange={(e) => setOnlyStock(e.target.checked)} className="size-4 accent-[#004f7d]" />
                                    Solo con stock disponible
                                </label>
                            </div>
                            <p className="text-xs text-slate-500">
                                <strong>Disponible</strong> = stock en almacén menos lo ya separado en otros pedidos.
                            </p>
                        </div>

                        {/* Catálogo */}
                        <div className="grid gap-2.5 md:grid-cols-2 2xl:grid-cols-3">
                            {visible.map((p) => {
                                const qty = cart[p.id] ?? 0
                                const tone = p.available <= 0
                                    ? 'bg-rose-100 text-rose-800 dark:bg-rose-500/20 dark:text-rose-200'
                                    : p.available < 10
                                        ? 'bg-amber-100 text-amber-800 dark:bg-amber-500/20 dark:text-amber-200'
                                        : 'bg-emerald-100 text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-200'

                                return (
                                    <div key={p.id} className={`rounded-xl border bg-white p-3.5 dark:bg-[#13222f] ${qty > 0 ? 'border-[#4f9a1f] shadow-[0_0_0_1px_#4f9a1f]' : 'border-[#004f7d]/10'}`}>
                                        <p className="text-base font-semibold leading-snug text-slate-900">{p.name}</p>
                                        <p className="mt-0.5 text-sm text-slate-500">
                                            {p.laboratory}{p.category && ` · ${p.category}`}{p.code && ` · Cód. ${p.code}`}
                                        </p>
                                        <div className="mt-3 flex items-end justify-between gap-3">
                                            <div className="space-y-1">
                                                <span className={`inline-block rounded-md px-2.5 py-1 text-sm font-bold ${tone}`}>
                                                    {p.available > 0 ? `Disponible ${p.available}` : 'Sin stock'}
                                                </span>
                                                <p className="text-xs text-slate-500">
                                                    En almacén {p.stock}{p.stock > p.available && ` · ${p.stock - p.available} separados`} · {money(p.price)}
                                                </p>
                                            </div>
                                            {canCreate && (p.available > 0 || qty > 0) && (
                                                qty === 0 ? (
                                                    <Button type="button" onClick={() => setQty(p.id, 1)} className="h-11 px-5 text-sm font-semibold">
                                                        <Plus className="mr-1 size-4" /> Agregar
                                                    </Button>
                                                ) : (
                                                    <Stepper value={qty} max={p.available} onChange={(n) => setQty(p.id, n)} />
                                                )
                                            )}
                                        </div>
                                    </div>
                                )
                            })}
                            {visible.length === 0 && (
                                <p className="rounded-xl border border-dashed p-10 text-center text-sm text-slate-500 md:col-span-2">No hay productos con esos filtros.</p>
                            )}
                        </div>
                    </>
                ) : (
                    <MyOrders orders={orders} canCancel={can('orders.cancel')} onRepeat={canCreate ? repeat : undefined} />
                )}
            </div>

            {/* Carrito fijo abajo */}
            {tab === 'new' && lines.length > 0 && (
                <div className="fixed inset-x-0 bottom-0 z-30 border-t border-[#004f7d]/15 bg-white/95 p-3 shadow-[0_-4px_16px_rgb(0_40_70/0.12)] backdrop-blur md:left-[var(--sidebar-width)] dark:bg-[#13222f]/95">
                    <div className="mx-auto flex max-w-5xl items-center gap-3">
                        <div className="min-w-0 flex-1">
                            <p className="text-sm font-semibold text-slate-900">{lines.length} producto(s) · {units} unidades</p>
                            <p className="text-xs text-slate-500">{money(total)} referencial</p>
                        </div>
                        <Button type="button" variant="ghost" className="h-12 px-3 text-slate-500" onClick={() => setCart({})} title="Vaciar">
                            <Trash2 className="size-5" />
                        </Button>
                        <Button type="button" onClick={() => setReviewOpen(true)} className="h-12 gap-2 bg-[#4f9a1f] px-5 text-base font-semibold hover:bg-[#438a18]">
                            <ShoppingCart className="size-5" /> Revisar pedido
                        </Button>
                    </div>
                </div>
            )}

            <MessageOrder
                open={messageOpen}
                onOpenChange={setMessageOpen}
                catalog={products}
                clients={clients}
                onApply={(picked, client) => {
                    setCart((c) => {
                        const next = { ...c }
                        picked.forEach(({ product, quantity }) => {
                            next[product.id] = Math.min(product.available, (next[product.id] ?? 0) + quantity)
                        })

                        return next
                    })
                    setPresetClient(client?.id ?? null)
                    setReviewOpen(true)
                }}
            />

            <ReviewDialog
                presetClient={presetClient}
                open={reviewOpen}
                onOpenChange={setReviewOpen}
                lines={lines}
                clients={clients}
                setQty={setQty}
                onSent={() => {
                    setCart({})
                    setReviewOpen(false)
                    setTab('mine')
                }}
            />
        </>
    )
}

/** Revisión final: cliente, productos agrupados por laboratorio y nota */
function ReviewDialog({ presetClient, open, onOpenChange, lines, clients, setQty, onSent }: {
    presetClient: number | null
    open: boolean
    onOpenChange: (v: boolean) => void
    lines: { product: CatalogProduct; qty: number }[]
    clients: ClientOption[]
    setQty: (id: number, qty: number) => void
    onSent: () => void
}) {
    const [clientId, setClientId] = useState<number | null>(null)
    const [clientSearch, setClientSearch] = useState('')
    const [notes, setNotes] = useState('')
    const [errors, setErrors] = useState<Record<string, string>>({})
    const [sending, setSending] = useState(false)

    // El cliente que se detectó en el mensaje de WhatsApp
    useEffect(() => {
        if (open && presetClient) {
            setClientId(presetClient)
        }
    }, [open, presetClient])

    const client = clients.find((c) => c.id === clientId)
    const matches = useMemo(() => {
        const q = normalize(clientSearch.trim())

        return q ? clients.filter((c) => normalize(`${c.name} ${c.document ?? ''} ${c.province ?? ''}`).includes(q)).slice(0, 30) : []
    }, [clients, clientSearch])

    const groups = useMemo(() => {
        const map = new Map<string, { product: CatalogProduct; qty: number }[]>()
        lines.forEach((l) => {
            const key = l.product.laboratory ?? 'Sin laboratorio'
            map.set(key, [...(map.get(key) ?? []), l])
        })

        return [...map.entries()]
    }, [lines])

    function send() {
        setSending(true)
        router.post('/orders', {
            client_id: clientId,
            notes,
            items: lines.map((l) => ({ product_id: l.product.id, quantity: l.qty })),
        }, {
            preserveScroll: true,
            onSuccess: (page) => {
                // Si el servidor rechazó por stock, llega como aviso y el carrito se conserva
                if (!(page.props as { flash?: { error?: string } }).flash?.error) {
                    setClientId(null)
                    setNotes('')
                    onSent()
                }
            },
            onError: (e) => setErrors(e as Record<string, string>),
            onFinish: () => setSending(false),
        })
    }

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="flex max-h-[92svh] flex-col gap-0 p-0 sm:max-w-lg">
                <DialogHeader className="border-b px-4 py-3">
                    <DialogTitle>Revisar pedido</DialogTitle>
                </DialogHeader>

                <div className="flex-1 space-y-4 overflow-y-auto px-4 py-3">
                    <div className="space-y-1.5">
                        <Label>Cliente <span className="text-red-500">*</span></Label>
                        {client ? (
                            <div className="flex items-center justify-between rounded-lg border border-[#004f7d]/30 bg-[#004f7d]/5 px-3 py-2.5">
                                <div>
                                    <p className="text-sm font-semibold">{client.name}</p>
                                    <p className="text-xs text-slate-500">{[client.document, client.province].filter(Boolean).join(' · ')}</p>
                                </div>
                                <Button type="button" variant="ghost" size="icon" onClick={() => setClientId(null)}><X className="size-4" /></Button>
                            </div>
                        ) : (
                            <>
                                <Input value={clientSearch} onChange={(e) => setClientSearch(e.target.value)} placeholder="Busca por nombre, RUC o ciudad" className="h-11 text-base" />
                                {matches.length > 0 && (
                                    <div className="max-h-48 divide-y overflow-y-auto rounded-lg border">
                                        {matches.map((c) => (
                                            <button key={c.id} type="button" onClick={() => setClientId(c.id)} className="block w-full px-3 py-2.5 text-left hover:bg-slate-50 dark:hover:bg-white/5">
                                                <p className="text-sm font-medium">{c.name}</p>
                                                <p className="text-xs text-slate-500">{[c.document, c.province].filter(Boolean).join(' · ')}</p>
                                            </button>
                                        ))}
                                    </div>
                                )}
                            </>
                        )}
                        {errors.client_id && <p className="text-sm text-red-600">{errors.client_id}</p>}
                    </div>

                    {groups.map(([labName, items]) => (
                        <div key={labName} className="space-y-1.5">
                            <p className="text-xs font-bold uppercase tracking-wide text-[#004f7d] dark:text-sky-300">{labName}</p>
                            {items.map(({ product, qty }) => (
                                <div key={product.id} className="flex items-center gap-3 rounded-lg border px-3 py-2">
                                    <div className="min-w-0 flex-1">
                                        <p className="text-sm font-medium leading-snug">{product.name}</p>
                                        <p className="text-xs text-slate-500">Disponible {product.available}</p>
                                    </div>
                                    <Stepper value={qty} max={product.available} onChange={(n) => setQty(product.id, n)} />
                                </div>
                            ))}
                        </div>
                    ))}

                    <div className="space-y-1.5">
                        <Label>Nota para almacén <span className="font-normal text-slate-400">(opcional)</span></Label>
                        <Textarea value={notes} onChange={(e) => setNotes(e.target.value)} rows={2} className="resize-none text-base" />
                    </div>
                </div>

                <div className="border-t p-3">
                    <Button type="button" disabled={!clientId || lines.length === 0 || sending} onClick={send} className="h-12 w-full bg-[#4f9a1f] text-base font-semibold hover:bg-[#438a18]">
                        {sending ? 'Enviando...' : `Enviar pedido (${lines.reduce((s, l) => s + l.qty, 0)} unidades)`}
                    </Button>
                </div>
            </DialogContent>
        </Dialog>
    )
}

function MyOrders({ orders, canCancel, onRepeat }: { orders: OrderRow[]; canCancel: boolean; onRepeat?: (order: OrderRow) => void }) {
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

    if (orders.length === 0) {
        return <p className="rounded-xl border border-dashed p-10 text-center text-sm text-slate-500">Todavía no tienes pedidos.</p>
    }

    return (
        <div className="grid gap-3 lg:grid-cols-2">
            {orders.map((o) => (
                <div key={o.id} className="rounded-xl border border-[#004f7d]/10 bg-white p-4 dark:bg-[#13222f]">
                    <div className="flex items-start justify-between gap-3">
                        <div>
                            <p className="text-base font-bold text-[#003a5c] dark:text-slate-100">{o.number}</p>
                            <p className="text-sm font-medium text-slate-800">{o.client}</p>
                            <p className="text-xs text-slate-500">{when(o.created_at)}{o.taker && ` · Atiende ${o.taker}`}</p>
                        </div>
                        <span className={`shrink-0 rounded-md px-2.5 py-1 text-xs font-bold ${STATUS[o.status].className}`}>{STATUS[o.status].label}</span>
                    </div>

                    <ul className="mt-3 divide-y rounded-lg border text-sm dark:divide-white/10">
                        {o.items.map((i) => {
                            const done = i.confirmed_quantity !== null
                            const missing = done && i.confirmed_quantity! < i.quantity

                            return (
                                <li key={i.id} className="flex items-center justify-between gap-3 px-3 py-2">
                                    <span className="min-w-0">
                                        {i.product}
                                        {i.laboratory && <span className="block text-xs text-slate-500">{i.laboratory}</span>}
                                    </span>
                                    <span className="shrink-0 text-right tabular-nums">
                                        {done ? (
                                            <>
                                                <strong className={missing ? 'text-rose-700 dark:text-rose-300' : 'text-emerald-700 dark:text-emerald-300'}>{i.confirmed_quantity}</strong>
                                                <span className="text-slate-500"> / {i.quantity}</span>
                                                {i.confirmed_quantity === 0 && <span className="block text-xs text-rose-700 dark:text-rose-300">No hay en almacén</span>}
                                            </>
                                        ) : (
                                            <strong>{i.quantity}</strong>
                                        )}
                                    </span>
                                </li>
                            )
                        })}
                    </ul>

                    {o.notes && <p className="mt-2 text-xs text-slate-500">Tu nota: {o.notes}</p>}
                    {o.warehouse_notes && <p className="mt-1 text-sm text-slate-700">Almacén: {o.warehouse_notes}</p>}

                    <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                        <span className="text-sm text-slate-500">{money(o.total)}</span>
                        <span className="ml-auto flex gap-1.5">
                            <Button type="button" variant="ghost" className="h-10 gap-1.5 px-3 text-slate-600" onClick={() => copy(o)} title="Copiar resumen para WhatsApp">
                                <Copy className="size-4" /> {copied === o.id ? '¡Copiado!' : 'Copiar'}
                            </Button>
                            {onRepeat && (
                                <Button type="button" variant="ghost" className="h-10 gap-1.5 px-3 text-[#004f7d] dark:text-sky-300" onClick={() => onRepeat(o)} title="Cargar estos productos en un pedido nuevo">
                                    <RotateCcw className="size-4" /> Repetir
                                </Button>
                            )}
                        </span>
                        {canCancel && o.status === 'pending' && (
                            <Button
                                type="button"
                                variant="outline"
                                className="h-10 text-rose-700"
                                onClick={() => window.confirm(`¿Anular el pedido ${o.number}?`) && router.patch(`/orders/${o.id}/cancel`, {}, { preserveScroll: true })}
                            >
                                Anular pedido
                            </Button>
                        )}
                    </div>
                </div>
            ))}
        </div>
    )
}
