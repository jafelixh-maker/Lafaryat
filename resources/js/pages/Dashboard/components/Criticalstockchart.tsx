import { Link } from '@inertiajs/react'

interface StockDataItem {
    name: string
    stock: number
    min: number
}

interface Props {
    data: StockDataItem[]
    outOfStock: number
    lowStock: number
}

/**
 * Productos bajo su stock mínimo. La barra gris es el mínimo; la parte de color, el stock actual.
 */
export function CriticalStockChart({ data, outOfStock, lowStock }: Props) {
    return (
        <section className="flex h-[320px] flex-col rounded-xl border border-slate-100 bg-white p-5 shadow-sm dark:border-white/10 dark:bg-[#13222f]">
            <header className="flex items-start justify-between gap-3">
                <div>
                    <h2 className="text-sm font-semibold text-[#003a5c] dark:text-slate-100">Monitoreo de stock crítico</h2>
                    <p className="text-xs text-slate-500">Stock actual frente al stock mínimo</p>
                </div>
                <p className="shrink-0 text-right text-xs text-slate-500">
                    <span className="font-semibold text-rose-600">{outOfStock}</span> agotados ·{' '}
                    <span className="font-semibold text-amber-600">{lowStock}</span> bajo mínimo
                </p>
            </header>

            {data.length === 0 ? (
                <p className="flex flex-1 items-center justify-center text-xs text-slate-400">Todos los productos están sobre su stock mínimo.</p>
            ) : (
                <ul className="mt-4 flex-1 space-y-3">
                    {data.map((item) => {
                        const pct = item.min > 0 ? Math.min(100, (item.stock / item.min) * 100) : 0
                        const out = item.stock <= 0

                        return (
                            <li key={item.name}>
                                <div className="flex items-baseline justify-between gap-3 text-xs">
                                    <span className="min-w-0 truncate font-medium text-slate-700 dark:text-slate-200" title={item.name}>{item.name}</span>
                                    <span className="shrink-0 tabular-nums text-slate-500">
                                        <b className={out ? 'text-rose-600' : 'text-slate-800 dark:text-slate-100'}>{item.stock}</b> / {item.min} mín.
                                    </span>
                                </div>
                                <div className="mt-1 h-2 overflow-hidden rounded-full bg-slate-100 dark:bg-white/10">
                                    <div
                                        className={`h-full rounded-full ${out ? 'bg-rose-500' : pct < 50 ? 'bg-amber-500' : 'bg-[#004f7d]'}`}
                                        style={{ width: `${out ? 2 : Math.max(pct, 4)}%` }}
                                    />
                                </div>
                            </li>
                        )
                    })}
                </ul>
            )}

            <Link href="/products?status=low_stock" className="mt-2 self-end text-xs font-medium text-[#004f7d] hover:underline dark:text-sky-300">
                Ver todos →
            </Link>
        </section>
    )
}
