/** Tipos y textos compartidos por las pantallas de pedidos (representante y almacén) */

export type OrderStatus = 'pending' | 'taken' | 'confirmed' | 'partial' | 'rejected' | 'cancelled'

export interface OrderItemRow {
    id: number
    product_id: number
    product: string | null
    code: string | null
    laboratory: string | null
    quantity: number
    confirmed_quantity: number | null
    unit_price: number
    stock: number | null
    reserved_others: number | null
    /** Solo en almacén: para verificar con el lector y sacar los lotes en orden FEFO */
    barcode?: string | null
    lots?: { id: number; number: string; expires: string | null; quantity: number }[] | null
}

export interface OrderRow {
    id: number
    number: string
    status: OrderStatus
    client: string | null
    client_province: string | null
    seller: string | null
    taker: string | null
    taken_by: number | null
    notes: string | null
    warehouse_notes: string | null
    departure_id: number | null
    created_at: string | null
    processed_at: string | null
    total: number
    items: OrderItemRow[]
}

export const STATUS: Record<OrderStatus, { label: string; className: string }> = {
    pending: { label: 'Pendiente', className: 'bg-amber-100 text-amber-800 dark:bg-amber-500/20 dark:text-amber-200' },
    taken: { label: 'En preparación', className: 'bg-sky-100 text-sky-800 dark:bg-sky-500/20 dark:text-sky-200' },
    confirmed: { label: 'Confirmado', className: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-200' },
    partial: { label: 'Confirmado en parte', className: 'bg-lime-100 text-lime-800 dark:bg-lime-500/20 dark:text-lime-200' },
    rejected: { label: 'Rechazado', className: 'bg-rose-100 text-rose-800 dark:bg-rose-500/20 dark:text-rose-200' },
    cancelled: { label: 'Anulado', className: 'bg-slate-200 text-slate-700 dark:bg-white/10 dark:text-slate-300' },
}

/** Resumen listo para pegar en WhatsApp: qué se pidió y qué se despachó */
export function orderSummaryText(order: OrderRow): string {
    const done = order.items.some((i) => i.confirmed_quantity !== null)
    const lines = order.items.map((i) => {
        if (!done) {
            return `• ${i.quantity} × ${i.product}`
        }

        const given = i.confirmed_quantity ?? 0
        const mark = given === i.quantity ? '✅' : given === 0 ? '❌' : '⚠️'

        return `${mark} ${given}/${i.quantity} × ${i.product}${given === 0 ? ' (no despachado)' : ''}`
    })

    return [
        `*${order.number}* · ${order.client ?? ''}`,
        `Estado: ${STATUS[order.status].label}`,
        '',
        ...lines,
        order.warehouse_notes ? `\nAlmacén: ${order.warehouse_notes}` : '',
    ].filter((l, idx, all) => l !== '' || all[idx - 1] !== '').join('\n').trim()
}

export const money =(n: number) => `S/ ${n.toLocaleString('es-PE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`

/** "hoy 10:35", "ayer 18:02" o "03/12 09:10" en hora local */
export function when(iso: string | null): string {
    if (!iso) {
        return '—'
    }

    const d = new Date(iso)
    const time = d.toLocaleTimeString('es-PE', { hour: '2-digit', minute: '2-digit' })
    const today = new Date()
    const yesterday = new Date()
    yesterday.setDate(today.getDate() - 1)

    if (d.toDateString() === today.toDateString()) {
        return `hoy ${time}`
    }

    if (d.toDateString() === yesterday.toDateString()) {
        return `ayer ${time}`
    }

    return `${d.toLocaleDateString('es-PE', { day: '2-digit', month: '2-digit' })} ${time}`
}
