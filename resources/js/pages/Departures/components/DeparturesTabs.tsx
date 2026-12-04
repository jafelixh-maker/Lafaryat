import { Link } from '@inertiajs/react'
import { useCan } from '@/hooks/use-can'

/** Pestañas de Salidas: el historial de salidas y los pedidos de los representantes por atender */
export function DeparturesTabs({ active, openOrders }: { active: 'departures' | 'orders'; openOrders?: number | null }) {
    const can = useCan()

    if (!can('order_processing.view')) {
        return null
    }

    const tab = (on: boolean) => `rounded-lg px-4 py-2 text-sm font-semibold transition-colors ${on
        ? 'bg-[#004f7d] text-white'
        : 'text-slate-600 hover:bg-[#004f7d]/8 dark:text-slate-300 dark:hover:bg-white/5'}`

    return (
        <div className="flex w-fit gap-1 rounded-xl border border-[#004f7d]/15 bg-white p-1 dark:bg-[#13222f]">
            {can('departures.view') && (
                <Link href="/departures" className={tab(active === 'departures')}>Salidas</Link>
            )}
            <Link href="/departures/orders" className={tab(active === 'orders')}>
                Atender pedidos
                {!!openOrders && <span className="ml-1.5 rounded-full bg-amber-400 px-1.5 text-xs text-slate-900">{openOrders}</span>}
            </Link>
        </div>
    )
}
