import { CalendarDays } from 'lucide-react'
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell } from 'recharts'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'

interface Props {
    data: { day: string; count: number; total: number }[]
}

// Rampa secuencial limpia que culmina en tu color de marca #2C4174
const COLS_RAMP = ['#E2E8F0', '#CBD5E1', '#94A3B8', '#64748B', '#475569', '#334155', '#2C4174']

function CustomTooltip({ active, payload, label }: any) {
    if (!active || !payload?.length) {
        return null
    }

    return (
        <div className="bg-white border border-slate-100 rounded-xl shadow-xl p-3 text-xs space-y-1">
            <p className="font-bold text-slate-800 mb-1">{label}</p>
            <p className="text-slate-500 font-medium">
                Transacciones: <span className="font-bold text-slate-800">{payload[0]?.value}</span>
            </p>
            {payload[0]?.payload?.total !== undefined && (
                <p className="text-[#2C4174] font-semibold pt-0.5 border-t border-slate-50">
                    Total: S/ {payload[0].payload.total.toFixed(2)}
                </p>
            )}
        </div>
    )
}

export function SalesByWeekdayChart({ data }: Props) {
    const hasSales = data.some((d) => d.count > 0)

    return (
        <Card className="border-slate-100 shadow-sm bg-white h-full">
            <CardHeader className="pb-4">
                <CardTitle className="text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center gap-2">
                    <CalendarDays className="h-4 w-4 text-[#2C4174]" />
                    Frecuencia Semanal de Ventas
                </CardTitle>
            </CardHeader>
            <CardContent>
                {!hasSales ? (
                    <div className="flex items-center justify-center h-56 text-slate-400 text-xs font-medium">
                        Sin ventas en el período
                    </div>
                ) : (
                    <ResponsiveContainer width="100%" height={230}>
                        <BarChart data={data} margin={{ top: 10, right: 5, left: -25, bottom: 5 }}>
                            <CartesianGrid strokeDasharray="4 4" stroke="#F1F5F9" vertical={false} />
                            <XAxis
                                dataKey="day"
                                tick={{ fontSize: 11, fill: '#94A3B8', fontWeight: 500 }}
                                tickLine={false}
                                axisLine={false}
                            />
                            <YAxis
                                tick={{ fontSize: 11, fill: '#94A3B8', fontWeight: 500 }}
                                tickLine={false}
                                axisLine={false}
                            />
                            <Tooltip content={<CustomTooltip />} />
                            <Bar dataKey="count" name="Ventas" radius={[4, 4, 0, 0]} maxBarSize={32}>
                                {data.map((_, index) => (
                                    <Cell
                                        key={`cell-${index}`}
                                        fill={COLS_RAMP[index % COLS_RAMP.length]}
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