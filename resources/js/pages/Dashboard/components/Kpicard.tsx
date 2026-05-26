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
    blue: { bg: 'bg-blue-50', text: 'text-blue-600', value: 'text-gray-900' },
    amber: { bg: 'bg-amber-50', text: 'text-amber-600', value: 'text-amber-600' },
    red: { bg: 'bg-red-50', text: 'text-red-600', value: 'text-red-600' },
    green: { bg: 'bg-green-50', text: 'text-green-600', value: 'text-gray-900' },
    gray: { bg: 'bg-gray-50', text: 'text-gray-400', value: 'text-gray-900' },
}

export function KpiCard({ title, value, subtitle, icon, color, alert }: Props) {
    const colors = COLOR_MAP[color]

    return (
        <Card className={alert ? 'border-current' : ''}>
            <CardContent className="pt-5 pb-4">
                <div className="flex items-start justify-between">
                    <div className="flex-1 min-w-0">
                        <p className="text-xs font-medium text-gray-500 uppercase tracking-wide">
                            {title}
                        </p>
                        <p className={`text-2xl font-bold mt-1 truncate ${colors.value}`}>
                            {value}
                        </p>
                        {subtitle && (
                            <p className="text-xs text-gray-400 mt-0.5">{subtitle}</p>
                        )}
                    </div>
                    <div className={`h-10 w-10 rounded-xl flex items-center justify-center shrink-0 ml-3 ${colors.bg} ${colors.text}`}>
                        {icon}
                    </div>
                </div>
            </CardContent>
        </Card>
    )
}