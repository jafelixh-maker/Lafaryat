import { Link } from '@inertiajs/react'
import { useCan } from '@/hooks/use-can'

/** Pestañas del módulo Productos: catálogo y pedidos de los representantes */
export function ProductsTabs({ active, openOrders }: { active: 'catalog' | 'orders'; openOrders?: number }) {
    const can = useCan()

    if (!can('order_processing.view')) {
        return null
    }

    const tab = (on: boolean) => `rounded-lg px-4 py-2 text-sm font-semibold transition-colors ${on
        ? 'bg-[#004f7d] text-white'
        : 'text-slate-600 hover:bg-[#004f7d]/8 dark:text-slate-300 dark:hover:bg-white/5'}`

    return (
        <div className="flex w-fit gap-1 rounded-xl border border-[#004f7d]/15 bg-white p-1 dark:bg-[#13222f]">
            {can('products.view') && (
                <Link href="/products" className={tab(active === 'catalog')}>Catálogo</Link>
            )}
            <Link href="/products/orders" className={tab(active === 'orders')}>
                Pedidos
                {!!openOrders && <span className="ml-1.5 rounded-full bg-amber-400 px-1.5 text-xs text-slate-900">{openOrders}</span>}
            </Link>
        </div>
    )
}
