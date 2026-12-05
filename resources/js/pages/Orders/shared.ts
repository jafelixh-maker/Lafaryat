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

/** label y badge; accent = borde izquierdo de la fila */
export const STATUS: Record<OrderStatus, { label: string; className: string; accent: string }> = {
    pending: { label: 'Pendiente', className: 'bg-amber-100 text-amber-800 dark:bg-amber-500/20 dark:text-amber-200', accent: 'border-l-amber-400' },
    taken: { label: 'En preparación', className: 'bg-sky-100 text-sky-800 dark:bg-sky-500/20 dark:text-sky-200', accent: 'border-l-sky-500' },
    confirmed: { label: 'Despachado completo', className: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-200', accent: 'border-l-emerald-500' },
    partial: { label: 'Despacho incompleto', className: 'bg-orange-100 text-orange-800 dark:bg-orange-500/20 dark:text-orange-200', accent: 'border-l-orange-500' },
    rejected: { label: 'Rechazado', className: 'bg-rose-100 text-rose-800 dark:bg-rose-500/20 dark:text-rose-200', accent: 'border-l-rose-500' },
    cancelled: { label: 'Anulado', className: 'bg-slate-200 text-slate-700 dark:bg-white/10 dark:text-slate-300', accent: 'border-l-slate-300' },
}

/** Color del "disponible" de un producto según lo que se pide */
export function stockTone(available: number, qty = 0): string {
    if (available <= 0 || qty > available) {
        return 'bg-rose-100 text-rose-700 dark:bg-rose-500/20 dark:text-rose-200'
    }

    if (available - qty < 5) {
        return 'bg-amber-100 text-amber-800 dark:bg-amber-500/20 dark:text-amber-200'
    }

    return 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300'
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
