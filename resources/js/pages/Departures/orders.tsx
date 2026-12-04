import { Head, router, usePage } from '@inertiajs/react'
import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { useCan } from '@/hooks/use-can'
import type { PageProps } from '@/types'
import { money, STATUS, when } from '../Orders/shared'
import type { OrderRow } from '../Orders/shared'
import { DeparturesTabs } from './components/DeparturesTabs'

interface Props extends PageProps {
    open: OrderRow[]
    done: OrderRow[]
}

/** Almacén: toma los pedidos de los representantes y los confirma según el stock */
export default function DepartureOrders({ open, done }: Props) {
    const pending = open.filter((o) => o.status === 'pending')
    const taken = open.filter((o) => o.status === 'taken')

    return (
        <>
            <Head title="Atender pedidos" />
            <div className="lafaryat-page">
                <div className="lafaryat-page-header">
                    <div>
                        <h1>Salidas</h1>
                        <p>Pedidos de los representantes: tómalos, revisa el stock y confirma lo que hay. Al confirmar se genera la salida.</p>
                    </div>
                </div>

                <DeparturesTabs active="orders" openOrders={open.length} />

                <Section title="En preparación" count={taken.length} empty="Nadie está preparando pedidos.">
                    {taken.map((o) => <OrderCard key={o.id} order={o} />)}
                </Section>

                <Section title="Pendientes" count={pending.length} empty="No hay pedidos pendientes.">
                    {pending.map((o) => <OrderCard key={o.id} order={o} />)}
                </Section>

                <Section title="Atendidos recientemente" count={done.length} empty="Aún no hay pedidos atendidos.">
                    {done.map((o) => <OrderCard key={o.id} order={o} />)}
                </Section>
            </div>
        </>
    )
}

function Section({ title, count, empty, children }: { title: string; count: number; empty: string; children: React.ReactNode }) {
    return (
        <section className="space-y-2">
            <h2 className="text-base font-semibold text-[#003a5c] dark:text-slate-100">
                {title} <span className="text-sm font-normal text-slate-500">({count})</span>
            </h2>
            {count === 0
                ? <p className="rounded-lg border border-dashed px-4 py-5 text-sm text-slate-500">{empty}</p>
                : <div className="grid gap-3 xl:grid-cols-2">{children}</div>}
        </section>
    )
}

function OrderCard({ order }: { order: OrderRow }) {
    const can = useCan()
    const { auth } = usePage().props as unknown as PageProps
    const canProcess = can('order_processing.confirm')
    const isOpen = order.status === 'pending' || order.status === 'taken'
    const editing = order.status === 'taken' && canProcess

    // Por defecto se atiende lo pedido hasta donde alcance el stock de almacén
    const [qty, setQty] = useState<Record<number, number>>(() => Object.fromEntries(
        order.items.map((i) => [i.id, Math.min(i.quantity, Math.max(0, i.stock ?? 0))]),
    ))
    const [notes, setNotes] = useState('')
    const [rejecting, setRejecting] = useState(false)
    const [busy, setBusy] = useState(false)

    const send = (url: string, data: Record<string, string | Record<number, number>> = {}) => {
        setBusy(true)
        router.patch(url, data, { preserveScroll: true, onFinish: () => setBusy(false) })
    }

    const units = Object.values(qty).reduce((s, n) => s + n, 0)

    return (
        <div className="rounded-xl border border-[#004f7d]/10 bg-white p-4 dark:bg-[#13222f]">
            <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                    <p className="text-base font-bold text-[#003a5c] dark:text-slate-100">{order.number} · {order.client}</p>
                    <p className="text-xs text-slate-500">
                        {order.client_province && `${order.client_province} · `}Representante: {order.seller} · {when(order.created_at)}
                        {order.taker && (order.taken_by === auth.user.id ? ' · Lo estás preparando tú' : ` · Lo prepara ${order.taker}`)}
                    </p>
                </div>
                <span className={`rounded-md px-2.5 py-1 text-xs font-bold ${STATUS[order.status].className}`}>{STATUS[order.status].label}</span>
            </div>

            <div className="mt-3 overflow-x-auto rounded-lg border dark:border-white/10">
                <table className="w-full text-sm">
                    <thead className="bg-[#f1f6fa] text-[11px] uppercase tracking-wide text-[#35546d] dark:bg-[#172a3a]">
                        <tr>
                            <th className="px-3 py-2 text-left">Producto</th>
                            <th className="px-2 py-2 text-right">Pedido</th>
                            {isOpen && <th className="px-2 py-2 text-right">En almacén</th>}
                            <th className="px-3 py-2 text-right">{isOpen ? 'Atender' : 'Atendido'}</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y dark:divide-white/5">
                        {order.items.map((i) => {
                            const stock = i.stock ?? 0
                            const noStock = isOpen && stock <= 0

                            return (
                                <tr key={i.id} className={noStock ? 'bg-rose-50/60 dark:bg-rose-500/10' : ''}>
                                    <td className="px-3 py-2">
                                        <p className="font-medium leading-snug">{i.product}</p>
                                        <p className="text-xs text-slate-500">
                                            {i.laboratory}
                                            {isOpen && !!i.reserved_others && ` · ${i.reserved_others} separados en otros pedidos`}
                                        </p>
                                        {noStock && <p className="text-xs font-semibold text-rose-700 dark:text-rose-300">No hay en almacén</p>}
                                    </td>
                                    <td className="px-2 py-2 text-right font-semibold tabular-nums">{i.quantity}</td>
                                    {isOpen && (
                                        <td className={`px-2 py-2 text-right tabular-nums ${stock < i.quantity ? 'font-semibold text-rose-700 dark:text-rose-300' : ''}`}>{stock}</td>
                                    )}
                                    <td className="px-3 py-2 text-right">
                                        {editing ? (
                                            <div className="flex items-center justify-end gap-1.5">
                                                <input
                                                    type="number"
                                                    min={0}
                                                    max={Math.min(i.quantity, stock)}
                                                    value={qty[i.id] ?? 0}
                                                    onChange={(e) => setQty({ ...qty, [i.id]: Math.min(i.quantity, stock, Math.max(0, parseInt(e.target.value) || 0)) })}
                                                    className="h-9 w-16 rounded-md border border-input bg-transparent px-2 text-right tabular-nums"
                                                />
                                                <button
                                                    type="button"
                                                    onClick={() => setQty({ ...qty, [i.id]: 0 })}
                                                    className={`h-9 rounded-md border px-2 text-xs font-semibold ${qty[i.id] === 0 ? 'border-rose-300 bg-rose-100 text-rose-800' : 'text-slate-600'}`}
                                                >
                                                    No hay
                                                </button>
                                            </div>
                                        ) : isOpen ? (
                                            <span className="text-slate-400">—</span>
                                        ) : (
                                            <span className={`font-semibold tabular-nums ${(i.confirmed_quantity ?? 0) < i.quantity ? 'text-rose-700 dark:text-rose-300' : 'text-emerald-700 dark:text-emerald-300'}`}>
                                                {i.confirmed_quantity ?? 0}
                                            </span>
                                        )}
                                    </td>
                                </tr>
                            )
                        })}
                    </tbody>
                </table>
            </div>

            {order.notes && <p className="mt-2 text-sm text-slate-600">Nota del representante: {order.notes}</p>}
            {order.warehouse_notes && <p className="mt-1 text-sm text-slate-600">Almacén: {order.warehouse_notes}</p>}
            {order.departure_id && (
                <a href={`/departures/${order.departure_id}`} className="mt-1 inline-block text-sm font-medium text-[#004f7d] underline dark:text-sky-300">Ver salida generada</a>
            )}

            {canProcess && isOpen && (
                <div className="mt-3 space-y-2">
                    {(editing || rejecting) && (
                        <Textarea
                            value={notes}
                            onChange={(e) => setNotes(e.target.value)}
                            rows={2}
                            placeholder={rejecting ? 'Motivo del rechazo (obligatorio)' : 'Nota para el representante (opcional)'}
                            className="resize-none"
                        />
                    )}
                    <div className="flex flex-wrap justify-end gap-2">
                        {order.status === 'pending' && !rejecting && (
                            <Button disabled={busy} onClick={() => send(`/orders/${order.id}/take`)} className="h-10 px-5 font-semibold">Tomar pedido</Button>
                        )}
                        {order.status === 'taken' && !rejecting && (
                            <>
                                <Button variant="ghost" disabled={busy} onClick={() => send(`/orders/${order.id}/release`)} className="h-10">Soltar</Button>
                                <Button
                                    disabled={busy}
                                    onClick={() => window.confirm(units > 0
                                        ? `Se registrará la salida de ${units} unidad(es) para ${order.client}. ¿Confirmar?`
                                        : 'No se atiende ninguna unidad: el pedido quedará rechazado. ¿Continuar?')
                                        && send(`/orders/${order.id}/confirm`, { items: qty, notes })}
                                    className="h-10 bg-[#4f9a1f] px-5 font-semibold hover:bg-[#438a18]"
                                >
                                    Confirmar ({units} u.)
                                </Button>
                            </>
                        )}
                        {rejecting ? (
                            <>
                                <Button variant="ghost" onClick={() => setRejecting(false)} className="h-10">Volver</Button>
                                <Button variant="destructive" disabled={busy || !notes.trim()} onClick={() => send(`/orders/${order.id}/reject`, { reason: notes })} className="h-10">Rechazar pedido</Button>
                            </>
                        ) : (
                            <Button variant="outline" onClick={() => setRejecting(true)} className="h-10 text-rose-700">Rechazar</Button>
                        )}
                    </div>
                </div>
            )}

            {!isOpen && <p className="mt-2 text-xs text-slate-500">Atendido {when(order.processed_at)} · {money(order.total)} pedido</p>}
        </div>
    )
}
