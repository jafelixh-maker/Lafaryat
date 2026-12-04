import { Minus, Plus } from 'lucide-react'

/** Cantidad con botones grandes − / + (cómodo con mouse y en pantallas táctiles) */
export function QtyStepper({ value, onChange, max, min = 1 }: { value: number; onChange: (v: number) => void; max?: number; min?: number }) {
    const clamp = (v: number) => Math.max(min, max !== undefined ? Math.min(v, Math.max(max, min)) : v)
    const over = max !== undefined && value > max

    return (
        <div className={`inline-flex items-center overflow-hidden rounded-xl border-2 bg-white dark:bg-[#0f1d29] ${over ? 'border-rose-400' : 'border-slate-200 dark:border-white/15'}`}>
            <button
                type="button"
                onClick={() => onChange(clamp(value - 1))}
                className="flex size-10 items-center justify-center text-slate-500 hover:bg-slate-100 disabled:opacity-30 dark:hover:bg-white/5"
                disabled={value <= min}
                aria-label="Restar"
            >
                <Minus className="size-4" />
            </button>
            <input
                type="number"
                inputMode="numeric"
                value={value || ''}
                min={min}
                onChange={(e) => onChange(Math.max(0, parseInt(e.target.value) || 0))}
                onBlur={() => onChange(clamp(value || min))}
                className="h-10 w-16 bg-transparent text-center text-lg font-bold tabular-nums text-slate-900 outline-none [appearance:textfield] dark:text-white [&::-webkit-inner-spin-button]:appearance-none"
            />
            <button
                type="button"
                onClick={() => onChange(clamp(value + 1))}
                className="flex size-10 items-center justify-center text-slate-500 hover:bg-slate-100 disabled:opacity-30 dark:hover:bg-white/5"
                disabled={max !== undefined && value >= max}
                aria-label="Sumar"
            >
                <Plus className="size-4" />
            </button>
        </div>
    )
}

/** Días que faltan para vencer y el color con que se muestran */
export function expiryInfo(date: string | null | undefined): { label: string; tone: string } {
    if (!date) {
        return { label: 'sin fecha', tone: 'bg-slate-100 text-slate-600 dark:bg-white/5 dark:text-slate-300' }
    }

    const d = new Date(`${date.slice(0, 10)}T00:00:00`)
    const days = Math.round((d.getTime() - new Date().setHours(0, 0, 0, 0)) / 86_400_000)
    const label = d.toLocaleDateString('es-PE', { day: '2-digit', month: 'short', year: 'numeric' })

    if (days < 0) {
        return { label: `vencido ${label}`, tone: 'bg-rose-100 text-rose-700 dark:bg-rose-500/15 dark:text-rose-300' }
    }

    if (days <= 90) {
        return { label: `vence ${label} (${days} d)`, tone: 'bg-amber-100 text-amber-800 dark:bg-amber-500/15 dark:text-amber-300' }
    }

    return { label: `vence ${label}`, tone: 'bg-emerald-50 text-emerald-800 dark:bg-emerald-500/10 dark:text-emerald-300' }
}
