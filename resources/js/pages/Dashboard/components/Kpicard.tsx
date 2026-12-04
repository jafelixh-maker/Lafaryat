interface Props {
    title: string
    value: string | number
    subtitle?: string
    tone: 'navy' | 'green' | 'amber' | 'red' | 'slate'
    solid?: boolean
}

// Franja de color a la izquierda y número grande; sin cajas de iconos
const TONES = {
    navy: { bar: 'bg-[#004f7d]', value: 'text-[#004f7d] dark:text-[#6cb8e6]' },
    green: { bar: 'bg-[#5aa62b]', value: 'text-[#3f8a1a] dark:text-[#9bd66b]' },
    amber: { bar: 'bg-amber-500', value: 'text-amber-600 dark:text-amber-400' },
    red: { bar: 'bg-rose-500', value: 'text-rose-600 dark:text-rose-400' },
    slate: { bar: 'bg-slate-300', value: 'text-slate-700' },
}

export function KpiCard({ title, value, subtitle, tone, solid }: Props) {
    if (solid) {
        return (
            <div className="relative overflow-hidden rounded-lg bg-gradient-to-br from-[#004f7d] to-[#003a5c] dark:from-[#0f6699] dark:to-[#0b4a70] px-4 py-3.5 text-white shadow-sm">
                <p className="text-xs font-medium text-white/75">{title}</p>
                <p className="mt-1 text-[1.75rem] font-bold leading-none tracking-tight">{value}</p>
                {subtitle && <p className="mt-1.5 text-xs text-[#a9dc7a]">{subtitle}</p>}
            </div>
        )
    }

    const t = TONES[tone]

    return (
        <div className="relative overflow-hidden rounded-lg border border-[#004f7d]/10 bg-white py-3.5 pl-5 pr-4 shadow-[0_1px_2px_rgb(0_63_99/0.06)]">
            <span className={`absolute inset-y-0 left-0 w-1 ${t.bar}`} />
            <p className="text-xs font-medium text-slate-500">{title}</p>
            <p className={`mt-1 text-[1.75rem] font-bold leading-none tracking-tight ${t.value}`}>{value}</p>
            {subtitle && <p className="mt-1.5 text-xs text-slate-500">{subtitle}</p>}
        </div>
    )
}
