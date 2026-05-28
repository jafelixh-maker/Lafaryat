"use client"

import { TrendingUp } from 'lucide-react'
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'

interface MonthlyMovementItem {
    month: string
    ingresos: number
    salidas: number
    total_ingresos: number
    total_salidas: number
}

interface Props {
    data: MonthlyMovementItem[]
}

interface CustomTooltipProps {
    active?: boolean
    payload?: any[]
    label?: string
}

function CustomTooltip({ active, payload, label }: CustomTooltipProps) {
    if (!active || !payload || !payload.length) {
        return null
    }

    return (
        <div className="bg-slate-950 border border-slate-800 rounded-xl shadow-2xl p-3 text-xs space-y-2 text-white animate-scaleUp">
            <p className="font-bold text-slate-400 border-b border-slate-800 pb-1.5 mb-1 font-mono">{label}</p>
            <div className="space-y-1.5 min-w-[140px]">
                {payload.map((entry: any) => {
                    return (
                        <div key={entry.name} className="flex items-center justify-between gap-4 font-medium">
                            <div className="flex items-center gap-2 text-slate-300">
                                <span className="w-2 h-2 rounded-full shrink-0" style={{ background: entry.color }} />
                                <span>{entry.name}:</span>
                            </div>
                            <span className="font-bold font-mono text-white">
                                {entry.value.toLocaleString('es-PE')}
                            </span>
                        </div>
                    )
                })}
            </div>
        </div>
    )
}

export function EntriesVsDeparturesChart({ data }: Props) {
    return (
        <Card className="border-slate-100 shadow-sm bg-white rounded-xl overflow-hidden">
            {/* Cabecera Analítica */}
            <CardHeader className="pb-4">
                <CardTitle className="text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center gap-2">
                    <TrendingUp className="h-4 w-4 text-primary" />
                    Balance de Movimientos por Mes
                </CardTitle>
            </CardHeader>

            <CardContent>
                {data.length === 0 ? (
                    <div className="flex flex-col items-center justify-center h-56 text-slate-400 text-xs font-medium">
                        <span>Sin datos en el período seleccionado</span>
                    </div>
                ) : (
                    <ResponsiveContainer width="100%" height={230}>
                        <LineChart data={data} margin={{ top: 10, right: 15, left: -20, bottom: 5 }}>
                            <CartesianGrid strokeDasharray="3 3" stroke="#F8FAFC" vertical={false} />

                            <XAxis
                                dataKey="month"
                                tick={{ fontSize: 11, fill: '#94A3B8', fontWeight: 600 }}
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
                                iconSize={6}
                                wrapperStyle={{ fontSize: 11, fontWeight: 700, paddingBottom: 12 }}
                            />

                            {/* ── CURVA 1: INGRESOS (Tu Color de Marca Eléctrico #215de5) ── */}
                            <Line
                                type="monotone"
                                dataKey="ingresos"
                                name="Ingresos"
                                stroke="#215de5"
                                strokeWidth={3}
                                dot={{ r: 0 }}
                                activeDot={{ r: 5, strokeWidth: 0, fill: '#215de5' }}
                            />

                            {/* ── CURVA 2: SALIDAS (Color Contraste Premium Fino) ── */}
                            <Line
                                type="monotone"
                                dataKey="salidas"
                                name="Salidas"
                                stroke="#0f172a"
                                strokeWidth={3}
                                dot={{ r: 0 }}
                                activeDot={{ r: 5, strokeWidth: 0, fill: '#0f172a' }}
                            />
                        </LineChart>
                    </ResponsiveContainer>
                )}
            </CardContent>
        </Card>
    )
}