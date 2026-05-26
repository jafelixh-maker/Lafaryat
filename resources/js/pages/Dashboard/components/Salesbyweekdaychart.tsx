import { CalendarDays } from 'lucide-react'
import {
    BarChart, Bar, XAxis, YAxis, CartesianGrid,
    Tooltip, ResponsiveContainer, Cell,
} from 'recharts'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'

interface Props {
    data: { day: string; count: number; total: number }[]
}

const COLORS = ['#c7d2fe', '#a5b4fc', '#818cf8', '#6366f1', '#4f46e5', '#4338ca', '#3730a3']

function CustomTooltip({ active, payload, label }: any) {
    if (!active || !payload?.length) {
        return null
    }

    return (
        <div className="bg-white border rounded-lg shadow-lg p-3 text-sm">
            <p className="font-semibold text-gray-900 mb-1">{label}</p>
            <p className="text-gray-600">
                Ventas: <span className="font-medium">{payload[0]?.value}</span>
            </p>
            {payload[0]?.payload?.total !== undefined && (
                <p className="text-gray-500 text-xs">
                    Total: S/ {payload[0].payload.total.toFixed(2)}
                </p>
            )}
        </div>
    )
}

export function SalesByWeekdayChart({ data }: Props) {
    return (
        <Card className="h-full">
            <CardHeader className="pb-2">
                <CardTitle className="text-sm font-semibold flex items-center gap-2">
                    <CalendarDays className="h-4 w-4 text-indigo-600" />
                    Ventas por día de la semana
                </CardTitle>
            </CardHeader>
            <CardContent>
                {data.every((d) => d.count === 0) ? (
                    <div className="flex items-center justify-center h-48 text-gray-400 text-sm">
                        Sin ventas en el período
                    </div>
                ) : (
                    <ResponsiveContainer width="100%" height={220}>
                        <BarChart data={data} margin={{ top: 5, right: 5, left: -20, bottom: 5 }}>
                            <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" vertical={false} />
                            <XAxis
                                dataKey="day"
                                tick={{ fontSize: 11, fill: '#6b7280' }}
                                tickLine={false}
                                axisLine={false}
                            />
                            <YAxis
                                tick={{ fontSize: 11, fill: '#6b7280' }}
                                tickLine={false}
                                axisLine={false}
                            />
                            <Tooltip content={<CustomTooltip />} />
                            <Bar dataKey="count" name="count" radius={[4, 4, 0, 0]}>
                                {data.map((_, index) => (
                                    <Cell
                                        key={index}
                                        fill={COLORS[index % COLORS.length]}
                                    />
                                ))}
                            </Bar>
                        </BarChart>
                    </ResponsiveContainer>
                )}
            </CardContent>
        </Card>
    )
}