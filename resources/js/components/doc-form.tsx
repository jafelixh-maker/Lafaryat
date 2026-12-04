import type { ReactNode } from 'react'

/**
 * Piezas sobrias para formularios de documentos (salidas, ingresos, pedidos):
 * paneles con borde fino, etiquetas pequeñas y tablas de detalle tipo planilla.
 */

export const fieldClass = 'h-9 w-full rounded-md border border-slate-300 bg-white px-2.5 text-sm text-slate-900 outline-none focus:border-[#004f7d] focus:ring-1 focus:ring-[#004f7d] dark:border-white/15 dark:bg-[#0f1d29] dark:text-white'

export const cellInputClass = 'h-8 w-full rounded border border-slate-300 bg-white px-2 text-sm tabular-nums outline-none focus:border-[#004f7d] focus:ring-1 focus:ring-[#004f7d] dark:border-white/15 dark:bg-[#0f1d29]'

export const thClass = 'border-b border-slate-200 bg-slate-50 px-2 py-2 text-left text-xs font-semibold text-slate-600 dark:border-white/10 dark:bg-white/5 dark:text-slate-300'

export const tdClass = 'border-b border-slate-100 px-2 py-1.5 align-middle dark:border-white/5'

export const money = (n: number) => `S/ ${n.toLocaleString('es-PE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`

/** 2027-03-31 → 31/03/2027 */
export const fmtDate = (iso: string | null | undefined) => (iso ? iso.slice(0, 10).split('-').reverse().join('/') : '—')

/** Color del vencimiento: rojo si ya venció, ámbar si vence en 90 días o menos */
export function expiryTone(iso: string | null | undefined): string {
    if (!iso) {
        return 'text-slate-400'
    }

    const days = (new Date(`${iso.slice(0, 10)}T00:00:00`).getTime() - new Date().setHours(0, 0, 0, 0)) / 86_400_000

    return days < 0 ? 'font-semibold text-rose-600' : days <= 90 ? 'font-semibold text-amber-600' : 'text-slate-700 dark:text-slate-300'
}

export function Panel({ title, actions, children, className = '' }: { title?: ReactNode; actions?: ReactNode; children: ReactNode; className?: string }) {
    return (
        <section className={`rounded-lg border border-slate-200 bg-white dark:border-white/10 dark:bg-[#13222f] ${className}`}>
            {(title || actions) && (
                <header className="flex flex-wrap items-center gap-2 border-b border-slate-200 px-4 py-2.5 dark:border-white/10">
                    <h2 className="mr-auto text-sm font-semibold text-slate-800 dark:text-slate-100">{title}</h2>
                    {actions}
                </header>
            )}
            {children}
        </section>
    )
}

export function Field({ label, children, className = '' }: { label: ReactNode; children: ReactNode; className?: string }) {
    return (
        <label className={`block ${className}`}>
            <span className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-300">{label}</span>
            {children}
        </label>
    )
}

/** Mensaje de error o aviso en una línea */
export function Notice({ tone = 'error', children }: { tone?: 'error' | 'warn' | 'info'; children: ReactNode }) {
    const tones = {
        error: 'border-rose-200 bg-rose-50 text-rose-800 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-200',
        warn: 'border-amber-200 bg-amber-50 text-amber-900 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-200',
        info: 'border-slate-200 bg-slate-50 text-slate-700 dark:border-white/10 dark:bg-white/5 dark:text-slate-200',
    }

    return <p className={`rounded-md border px-3 py-2 text-sm ${tones[tone]}`}>{children}</p>
}
