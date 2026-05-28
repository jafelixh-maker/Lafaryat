"use client"

import { CalendarDays } from 'lucide-react'
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell } from 'recharts'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'

interface ChartDataItem {
    day: string
    count: number
    total: number
}

interface Props {
    data: ChartDataItem[]
}

// ── RAMPA DE COLOR VIBRANTE BASADA EN #215de5 ─────────────────────────────────
// Escala monocromática balanceada desde un tono pastel hasta tu azul de marca puro
const COLS_RAMP = [
    '#D2DFFE', // Dom - Azul pastel muy suave (baja intensidad)
    '#AABFFE', // Lun - Azul cielo claro
    '#829FFE', // Mar - Azul intermedio suave
    '#5F82FA', // Mié - Azul intermedio activo
    '#4369F6', // Jue - Tono cercano al principal
    '#215de5', // Vie - Tu color de marca puro (pico de semana)
    '#1644B8'  // Sáb - Azul eléctrico profundo para cierre de alta actividad
]

interface CustomTooltipProps {
    active?: boolean
    payload?: any[]
    label?: string
}

function CustomTooltip({ active, payload, label }: CustomTooltipProps) {
    if (!active || !payload || !payload.length) {
        return null
    }

    const currentPayload = payload[0]?.payload

    return (
        <div className="bg-slate-950 border border-slate-800 rounded-xl shadow-2xl p-3 text-xs space-y-1 text-white animate-scaleUp">
            <p className="font-bold text-slate-400 mb-1">{label}</p>
            <p className="text-slate-300 font-medium">
                Transacciones: <span className="font-bold text-white font-mono">{payload[0]?.value}</span>
            </p>
            {currentPayload?.total !== undefined && (
                <p className="text-emerald-400 font-bold pt-1.5 border-t border-slate-800 mt-1 font-mono">
                    Total: S/ {parseFloat(currentPayload.total).toFixed(2)}
                </p>
            )}
        </div>
    )
}

export function SalesByWeekdayChart({ data }: Props) {
    const hasSales = data.some((d) => {
        return d.count > 0
    })

    return (
        <Card className="border-slate-100 shadow-sm bg-white h-full rounded-xl overflow-hidden">
            <CardHeader className="pb-4">
                <CardTitle className="text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center gap-2">
                    <CalendarDays className="h-4 w-4 text-primary" />
                    Frecuencia Semanal de Ventas
                </CardTitle>
            </CardHeader>

            <CardContent>
                {!hasSales ? (
                    <div className="flex flex-col items-center justify-center h-56 text-slate-400 text-xs font-medium">
                        <span>Sin registros de ventas en el período</span>
                    </div>
                ) : (
                    <ResponsiveContainer width="100%" height={230}>
                        <BarChart data={data} margin={{ top: 10, right: 5, left: -25, bottom: 5 }}>
                            <CartesianGrid strokeDasharray="3 3" stroke="#F8FAFC" vertical={false} />

                            <XAxis
                                dataKey="day"
                                tick={{ fontSize: 11, fill: '#94A3B8', fontWeight: 600 }}
                                tickLine={false}
                                axisLine={false}
                            />

                            <YAxis
                                tick={{ fontSize: 11, fill: '#94A3B8', fontWeight: 500 }}
                                tickLine={false}
                                axisLine={false}
                            />

                            <Tooltip content={<CustomTooltip />} cursor={{ fill: '#F8FAFC', radius: 6 }} />

                            <Bar dataKey="count" name="Ventas" radius={[6, 6, 0, 0]} maxBarSize={28}>
                                {data.map((_, index) => {
                                    return (
                                        <Cell
                                            key={`cell-${index}`}
                                            fill={COLS_RAMP[index % COLS_RAMP.length]}
                                            className="transition-all duration-300 hover:opacity-85 cursor-pointer"
                                        />
                                    )
                                })}
                            </Bar>
                        </BarChart>
                    </ResponsiveContainer>
                )}
            </CardContent>
        </Card>
    )
}