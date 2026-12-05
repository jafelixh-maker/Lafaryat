import type { ReactNode } from 'react'

/** Piezas comunes de los reportes: mismos controles y tablas sobrias en todos */

export const controlClass = 'h-8 w-full rounded-md border border-slate-300 bg-white px-2 text-sm text-slate-800 outline-none focus:border-[#004f7d] focus:ring-1 focus:ring-[#004f7d] dark:border-white/15 dark:bg-[#0f1d29] dark:text-slate-100'

export const th = 'whitespace-nowrap border-b border-slate-200 bg-slate-50 px-3 py-2 text-left text-xs font-semibold text-slate-600 dark:border-white/10 dark:bg-[#172a3a] dark:text-slate-300'
export const td = 'border-b border-slate-100 px-3 py-2 align-top text-sm text-slate-700 dark:border-white/5 dark:text-slate-200'

export const money = (n: number) => `S/ ${n.toLocaleString('es-PE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
export const units = (n: number) => n.toLocaleString('es-PE')

export function todayIso(): string {
    const now = new Date()

    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`
}

export function Field({ label, children, className = '' }: { label: string; children: ReactNode; className?: string }) {
    return (
        <label className={`block min-w-40 ${className}`}>
            <span className="mb-1 block text-xs text-slate-500">{label}</span>
            {children}
        </label>
    )
}

export function Filters({ children }: { children: ReactNode }) {
    return <div className="flex flex-wrap items-end gap-3">{children}</div>
}

/** Totales en una línea: "Productos: 614 · Unidades: 54 000" */
export function Totals({ items }: { items: { label: string; value: ReactNode }[] }) {
    return (
        <p className="mt-2 flex flex-wrap gap-x-5 gap-y-1 text-sm text-slate-600 dark:text-slate-300">
            {items.map((i) => (
                <span key={i.label}>
                    {i.label}: <b className="font-semibold text-slate-900 dark:text-white">{i.value}</b>
                </span>
            ))}
        </p>
    )
}
