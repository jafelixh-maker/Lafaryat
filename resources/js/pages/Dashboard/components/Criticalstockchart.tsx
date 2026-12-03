"use client"

import { AlertTriangle, TrendingUp } from "lucide-react"
import { Bar, BarChart, XAxis, YAxis, Cell, LabelList } from "recharts"
import { Card, CardContent, CardDescription, CardFooter, CardTitle } from "@/components/ui/card"
import { ChartContainer, ChartTooltip } from "@/components/ui/chart"
import type { ChartConfig } from "@/components/ui/chart"

interface StockDataItem {
    name: string
    stock: number
    min: number
}

interface Props {
    data: StockDataItem[]
}

const chartConfig = {
    stock: {
        label: "Stock Actual",
        color: "#004f7d",
    },
} satisfies ChartConfig

function CustomTooltip({ active, payload }: any) {
    if (!active || !payload || !payload.length) {
        return null
    }

    const item = payload[0].payload

    return (
        <div className="bg-slate-950 border border-slate-800 rounded-xl shadow-2xl p-3 text-xs space-y-1 text-white animate-scaleUp">
            <p className="font-bold text-slate-400 mb-1">{item.name}</p>
            <div className="space-y-1 font-medium">
                <p className="text-slate-300">
                    Stock Actual: <span className="font-bold text-white font-mono">{item.stock} uds.</span>
                </p>
                <p className="text-slate-300">
                    Punto de Reposición: <span className="font-bold text-amber-400 font-mono">{item.min} uds.</span>
                </p>
                <p className="text-rose-400 font-bold pt-1 border-t border-slate-800 mt-1">
                    Déficit: <span className="font-mono">-{item.min - item.stock} uds.</span>
                </p>
            </div>
        </div>
    )
}

export function CriticalStockChart({ data }: Props) {
    const limitData = data.slice(0, 5)

    return (
        <Card className="flex flex-col border-slate-100 shadow-sm bg-white h-[360px] p-6 justify-between rounded-xl overflow-hidden">
            {/* Encabezado */}
            <div className="space-y-1">
                <CardTitle className="text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center gap-2">
                    <AlertTriangle className="h-4 w-4 text-amber-500" />
                    Monitoreo de Stock Crítico
                </CardTitle>
                <CardDescription className="text-xs text-slate-500">
                    Niveles actuales de inventario frente al stock mínimo
                </CardDescription>
            </div>

            {/* Área de Gráfico */}
            <CardContent className="flex-1 p-0 flex items-center mt-2 justify-center">
                {limitData.length === 0 ? (
                    <div className="flex flex-col items-center justify-center h-40 text-slate-400 text-xs font-medium w-full">
                        <span>✓ Todos los productos tienen stock suficiente</span>
                    </div>
                ) : (
                    <ChartContainer config={chartConfig} className="w-full max-h-[160px]">
                        <BarChart
                            accessibilityLayer
                            data={limitData}
                            layout="vertical"
                            margin={{
                                left: 0,
                                right: 0, // Espacio calibrado para que la etiqueta inline no sufra recortes
                                top: 0,
                                bottom: 0
                            }}
                        >
                            <XAxis type="number" dataKey="stock" />

                            <YAxis
                                dataKey="name"
                                type="category"
                                tickLine={true}
                                tickMargin={12}
                                axisLine={true}
                                width={85}
                                tick={{ fill: '#475569', fontSize: 11, fontWeight: 600 }}
                                tickFormatter={(value) => {
                                    return value.length > 12 ? `${value.slice(0, 11)}...` : value
                                }}
                            />

                            <ChartTooltip cursor={{ fill: '#020911', radius: 4 }} content={<CustomTooltip />} />

                            <Bar dataKey="stock" radius={4} maxBarSize={20} >
                                {limitData.map((item, index) => {
                                    let barColor = "#004f7d"

                                    if (item.stock === 0) {
                                        barColor = "#E11D48"
                                    } else if (item.stock <= item.min) {
                                        barColor = "#5F82FA"
                                    }

                                    return (
                                        <Cell
                                            key={`cell-${index}`}
                                            fill={barColor}
                                            className="transition-all duration-200 hover:opacity-90"
                                        />
                                    )
                                })}

                                {/* ── SOLUCIÓN DE TIPADO ABSOLUTO (3 ARGUMENTOS EXPLÍCITOS) ── */}
                                <LabelList
                                    dataKey="stock"
                                    position="right"
                                    offset={12}
                                    content={(props: any) => {
                                        const { x, y, width, height, value, index } = props

                                        const item = limitData[index]

                                        return (
                                            <text
                                                x={x + width + 12}
                                                y={y + height / 2}
                                                dominantBaseline="middle"
                                                className="fill-slate-800 font-mono font-black text-xs"
                                            >
                                                {value} / {item?.min ?? "--"} min
                                            </text>
                                        )
                                    }}
                                />
                            </Bar>
                        </BarChart>
                    </ChartContainer>
                )}
            </CardContent>

            {/* Pie de Tarjeta */}
            <CardFooter className="flex-col items-start gap-1.5 p-0 pt-4 border-t border-slate-50">
                <div className="flex gap-2 items-center text-xs leading-none font-bold text-slate-900 w-full">
                    <span>Niveles críticos detectados</span>
                    <TrendingUp className="h-3.5 w-3.5 text-amber-500" />

                    <div className="ml-auto flex items-center gap-3 text-[10px] text-slate-400 font-bold">
                        <span className="flex items-center gap-1">
                            <span className="w-2 h-2 rounded-sm bg-[#E11D48]" /> Agotado
                        </span>
                        <span className="flex items-center gap-1">
                            <span className="w-2 h-2 rounded-sm bg-[#5F82FA]" /> Bajo Mínimo
                        </span>
                    </div>
                </div>
                <div className="leading-none text-slate-400 text-[11px] font-semibold mt-0.5">
                    La relación indica: <span className="font-mono font-bold text-slate-600">Stock Actual / Stock Mínimo</span> requerido para evitar quiebres.
                </div>
            </CardFooter>
        </Card>
    )
}
