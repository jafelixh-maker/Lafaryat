import type { ReactNode } from 'react'
import { Card, CardContent } from '@/components/ui/card'

interface Props {
    title: string
    value: string | number
    subtitle?: string
    icon: ReactNode
    color: 'blue' | 'amber' | 'red' | 'green' | 'gray'
    alert?: boolean
}

const COLOR_MAP = {
    blue: { bg: 'bg-[#2C4174]/10', text: 'text-[#2C4174]', value: 'text-slate-900', border: 'border-l-4 border-l-[#2C4174]' },
    amber: { bg: 'bg-amber-50', text: 'text-amber-600', value: 'text-amber-700', border: 'border-l-4 border-l-amber-500' },
    red: { bg: 'bg-rose-50', text: 'text-rose-600', value: 'text-rose-700', border: 'border-l-4 border-l-rose-500' },
    green: { bg: 'bg-emerald-50', text: 'text-emerald-600', value: 'text-slate-900', border: 'border-l-4 border-l-emerald-500' },
    gray: { bg: 'bg-slate-50', text: 'text-slate-400', value: 'text-slate-900', border: 'border-l-0' },
}

export function KpiCard({ title, value, subtitle, icon, color, alert }: Props) {
    const colors = COLOR_MAP[color]

    return (
        <Card className={`overflow-hidden transition-all duration-200 hover:shadow-md bg-white border-slate-100 ${alert ? colors.border : 'border-l-4 border-l-transparent'}`}>
            <CardContent className="pt-6 pb-5 px-5">
                <div className="flex items-start justify-between">
                    <div className="flex-1 min-w-0">
                        <p className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
                            {title}
                        </p>
                        <p className={`text-2xl font-bold mt-1.5 tracking-tight ${colors.value}`}>
                            {value}
                        </p>
                        {subtitle && (
                            <p className="text-xs text-slate-400 font-medium mt-1 flex items-center gap-1">
                                {subtitle}
                            </p>
                        )}
                    </div>
                    <div className={`h-11 w-11 rounded-xl flex items-center justify-center shrink-0 ml-3 shadow-sm ${colors.bg} ${colors.text}`}>
                        {icon}
                    </div>
                </div>
            </CardContent>
        </Card>
    )
}