import { TrendingUp } from 'lucide-react'
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'

interface Props {
    data: {
        month: string
        ingresos: number
        salidas: number
        total_ingresos: number
        total_salidas: number
    }[]
}

function CustomTooltip({ active, payload, label }: any) {
    if (!active || !payload?.length) {
        return null
    }

    return (
        <div className="bg-white border border-slate-100 rounded-xl shadow-xl p-3 text-xs space-y-1.5">
            <p className="font-bold text-slate-800 border-b border-slate-50 pb-1 mb-1">{label}</p>
            {payload.map((entry: any) => (
                <div key={entry.name} className="flex items-center justify-between gap-6">
                    <div className="flex items-center gap-2">
                        <span className="w-2 h-2 rounded-full" style={{ background: entry.color }} />
                        <span className="text-slate-500 font-medium">{entry.name}:</span>
                    </div>
                    <span className="font-bold text-slate-800">{entry.value.toLocaleString()}</span>
                </div>
            ))}
        </div>
    )
}

export function EntriesVsDeparturesChart({ data }: Props) {
    return (
        <Card className="border-slate-100 shadow-sm bg-white">
            <CardHeader className="pb-4">
                <CardTitle className="text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center gap-2">
                    <TrendingUp className="h-4 w-4 text-[#2C4174]" />
                    Balance de Movimientos por Mes
                </CardTitle>
            </CardHeader>
            <CardContent>
                {data.length === 0 ? (
                    <div className="flex items-center justify-center h-56 text-slate-400 text-xs font-medium">
                        Sin datos en el período seleccionado
                    </div>
                ) : (
                    <ResponsiveContainer width="100%" height={230}>
                        <LineChart data={data} margin={{ top: 10, right: 15, left: -20, bottom: 5 }}>
                            <CartesianGrid strokeDasharray="4 4" stroke="#F1F5F9" vertical={false} />
                            <XAxis
                                dataKey="month"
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
                            <Legend
                                verticalAlign="top"
                                align="right"
                                iconType="circle"
                                iconSize={8}
                                wrapperStyle={{ fontSize: 11, fontWeight: 600, color: '#64748B' }}
                            />
                            <Line
                                type="monotone"
                                dataKey="ingresos"
                                name="Ingresos"
                                stroke="#93C5FD"
                                strokeWidth={3}
                                dot={{ r: 0 }}
                                activeDot={{ r: 6, strokeWidth: 0, fill: '#93C5FD' }}
                            />
                            <Line
                                type="monotone"
                                dataKey="salidas"
                                name="Salidas"
                                stroke="#2C4174"
                                strokeWidth={3}
                                dot={{ r: 0 }}
                                activeDot={{ r: 6, strokeWidth: 0, fill: '#2C4174' }}
                            />
                        </LineChart>
                    </ResponsiveContainer>
                )}
            </CardContent>
        </Card>
    )
}