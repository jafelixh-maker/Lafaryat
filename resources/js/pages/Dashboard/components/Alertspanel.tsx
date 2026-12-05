import { Link } from '@inertiajs/react'
import { useState } from 'react'
import { fmtDate } from '@/components/doc-form'
import type { Batch, Product, StockMovement } from '@/types'

interface Props {
    lowStockProducts: Product[]
    /** Total de productos bajo mínimo (la lista trae solo los primeros) */
    lowStockTotal: number
    expiringBatches: Batch[]
    recentMovements: StockMovement[]
}

const MOVEMENT_LABEL: Record<string, string> = {
    entry: 'Ingreso',
    exit: 'Salida',
    transfer: 'Transferencia',
    loss: 'Merma',
    expired: 'Baja venc.',
    adjustment: 'Ajuste',
}

type Tab = 'activity' | 'expiring' | 'stock'

const th = 'sticky top-0 bg-slate-50 px-2 py-1.5 text-left text-[11px] font-semibold uppercase tracking-wide text-slate-500 dark:bg-[#172a3a] dark:text-slate-400'
const td = 'border-t border-slate-100 px-2 py-1.5 align-middle dark:border-white/5'

function daysUntil(date: string) {
    return Math.round((new Date(`${date.slice(0, 10)}T00:00:00`).getTime() - new Date().setHours(0, 0, 0, 0)) / 86_400_000)
}

function dateTime(iso: string | null | undefined) {
    if (!iso) {
        return '—'
    }

    const d = new Date(iso)

    return `${d.toLocaleDateString('es-PE', { day: '2-digit', month: '2-digit' })} ${d.toLocaleTimeString('es-PE', { hour: '2-digit', minute: '2-digit' })}`
}

/** Panel del inicio: últimos movimientos del kardex, lotes vencidos o por vencer y stock bajo */
export function AlertsPanel({ lowStockProducts, lowStockTotal, expiringBatches, recentMovements }: Props) {
    const [tab, setTab] = useState<Tab>('activity')
    const expiredCount = expiringBatches.filter((b) => b.expiration_date && daysUntil(b.expiration_date) < 0).length

    const tabs: { key: Tab; label: string; count?: number; tone?: string }[] = [
        { key: 'activity', label: 'Kardex' },
        { key: 'expiring', label: 'Vencimientos', count: expiringBatches.length, tone: expiredCount ? 'bg-rose-600' : 'bg-amber-500' },
        { key: 'stock', label: 'Stock bajo', count: lowStockTotal, tone: 'bg-amber-500' },
    ]

    const link = {
        activity: { href: '/stock-movements', label: 'Ver kardex completo' },
        expiring: { href: '/batches?expiring_within=90', label: 'Ver lotes' },
        stock: { href: '/products?status=low_stock', label: 'Ver productos' },
    }[tab]

    return (
        <section className="flex h-[360px] flex-col overflow-hidden rounded-lg border border-slate-200 bg-white dark:border-white/10 dark:bg-[#13222f]">
            <header className="flex items-center gap-1 border-b border-slate-200 px-3 dark:border-white/10">
                <h2 className="mr-3 py-2.5 text-sm font-semibold text-[#003a5c] dark:text-slate-100">Actividad y alertas</h2>
                {tabs.map((t) => (
                    <button
                        key={t.key}
                        type="button"
                        onClick={() => setTab(t.key)}
                        className={`-mb-px flex items-center gap-1.5 border-b-2 px-3 py-2.5 text-xs font-semibold ${tab === t.key ? 'border-[#004f7d] text-[#004f7d] dark:border-sky-300 dark:text-sky-300' : 'border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'}`}
                    >
                        {t.label}
                        {!!t.count && <span className={`rounded px-1.5 text-[10px] text-white ${t.tone}`}>{t.count}</span>}
                    </button>
                ))}
                <Link href={link.href} className="ml-auto text-xs font-medium text-[#004f7d] hover:underline dark:text-sky-300">{link.label} →</Link>
            </header>

            <div className="min-h-0 flex-1 overflow-y-auto">
                {tab === 'activity' && (
                    recentMovements.length === 0 ? <Empty text="Todavía no hay movimientos." /> : (
                        <table className="w-full text-xs">
                            <thead>
                                <tr>
                                    <th className={`${th} w-24`}>Fecha</th>
                                    <th className={th}>Producto</th>
                                    <th className={`${th} w-24`}>Tipo</th>
                                    <th className={`${th} w-24`}>Documento</th>
                                    <th className={`${th} w-28`}>Usuario</th>
                                    <th className={`${th} w-16 text-right`}>Cant.</th>
                                </tr>
                            </thead>
                            <tbody>
                                {recentMovements.map((m) => (
                                    <tr key={m.id}>
                                        <td className={`${td} whitespace-nowrap text-slate-500`}>{dateTime(m.moved_at)}</td>
                                        <td className={`${td} max-w-0 truncate font-medium text-slate-800 dark:text-slate-100`} title={m.product?.name}>{m.product?.name}</td>
                                        <td className={`${td} text-slate-600 dark:text-slate-300`}>{MOVEMENT_LABEL[m.type] ?? m.type}</td>
                                        <td className={`${td} font-mono text-[11px] text-slate-500`}>{m.reference}</td>
                                        <td className={`${td} truncate text-slate-500`}>{m.user?.name?.split(' ')[0]}</td>
                                        <td className={`${td} text-right font-semibold tabular-nums ${m.quantity > 0 ? 'text-emerald-700 dark:text-emerald-400' : 'text-rose-600'}`}>
                                            {m.quantity > 0 ? '+' : ''}{m.quantity}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    )
                )}

                {tab === 'expiring' && (
                    expiringBatches.length === 0 ? <Empty text="No hay lotes vencidos ni por vencer en los próximos 90 días." /> : (
                        <table className="w-full text-xs">
                            <thead>
                                <tr>
                                    <th className={th}>Producto</th>
                                    <th className={`${th} w-28`}>Lote</th>
                                    <th className={`${th} w-24`}>Vence</th>
                                    <th className={`${th} w-16 text-right`}>Cant.</th>
                                    <th className={`${th} w-36`}>Situación</th>
                                </tr>
                            </thead>
                            <tbody>
                                {expiringBatches.map((b) => {
                                    const days = daysUntil(b.expiration_date ?? '9999-12-31')

                                    return (
                                        <tr key={b.id}>
                                            <td className={`${td} max-w-0 truncate font-medium text-slate-800 dark:text-slate-100`} title={b.product?.name}>{b.product?.name}</td>
                                            <td className={`${td} font-mono text-[11px]`}>{b.batch_number}</td>
                                            <td className={td}>{fmtDate(b.expiration_date)}</td>
                                            <td className={`${td} text-right tabular-nums`}>{b.current_quantity}</td>
                                            <td className={td}>
                                                {days < 0 ? (
                                                    <span className="font-semibold text-rose-600">Vencido hace {-days} d · retirar</span>
                                                ) : (
                                                    <span className={days <= 7 ? 'font-semibold text-rose-600' : 'text-amber-700 dark:text-amber-400'}>
                                                        {days === 0 ? 'Vence hoy' : `Vence en ${days} d`}
                                                    </span>
                                                )}
                                            </td>
                                        </tr>
                                    )
                                })}
                            </tbody>
                        </table>
                    )
                )}

                {tab === 'stock' && (
                    lowStockProducts.length === 0 ? <Empty text="Ningún producto está por debajo de su stock mínimo." /> : (
                        <table className="w-full text-xs">
                            <thead>
                                <tr>
                                    <th className={th}>Producto</th>
                                    <th className={`${th} w-48`}>Laboratorio</th>
                                    <th className={`${th} w-16 text-right`}>Stock</th>
                                    <th className={`${th} w-16 text-right`}>Mínimo</th>
                                    <th className={`${th} w-24`}>Situación</th>
                                </tr>
                            </thead>
                            <tbody>
                                {lowStockProducts.map((p) => (
                                    <tr key={p.id}>
                                        <td className={`${td} max-w-0 truncate font-medium text-slate-800 dark:text-slate-100`} title={p.name}>{p.name}</td>
                                        <td className={`${td} max-w-0 truncate text-slate-500`}>{p.laboratory?.name}</td>
                                        <td className={`${td} text-right font-semibold tabular-nums`}>{p.current_stock}</td>
                                        <td className={`${td} text-right tabular-nums text-slate-500`}>{p.min_stock}</td>
                                        <td className={td}>
                                            {p.current_stock <= 0
                                                ? <span className="font-semibold text-rose-600">Agotado</span>
                                                : <span className="text-amber-700 dark:text-amber-400">Bajo mínimo</span>}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    )
                )}
            </div>
        </section>
    )
}

function Empty({ text }: { text: string }) {
    return <p className="flex h-full items-center justify-center p-6 text-center text-sm text-slate-500">{text}</p>
}
