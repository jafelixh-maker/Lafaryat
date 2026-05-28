"use client"

import { Award } from "lucide-react"
import * as React from "react"
import { Label, Pie, PieChart } from "recharts"
import { Card, CardContent, CardTitle, CardDescription } from "@/components/ui/card"
import { ChartContainer, ChartTooltip, ChartTooltipContent } from "@/components/ui/chart"
import type { ChartConfig } from "@/components/ui/chart"

interface Props {
    data: { name: string; qty: number; amount: number }[]
}

export function TopProductsChart({ data }: Props) {
    const limitData = React.useMemo(() => {
        return data.slice(0, 3)
    }, [data])

    const totalUnits = React.useMemo(() => {
        return limitData.reduce((acc, curr) => {
            return acc + curr.qty
        }, 0)
    }, [limitData])

    const chartData = limitData.map((item, index) => {
        return {
            product: item.name,
            qty: item.qty,
            fill: `var(--color-prod-${index + 1})`
        }
    })

    // ── NUEVA CONFIGURACIÓN DE COLOR CONFIGURADA EN #215de5 ──────────────────
    const chartConfig = {
        qty: { label: "Unidades" },
        "prod-1": { label: limitData[0]?.name || "N/A", color: "#215de5" }, // Color de marca principal puro
        "prod-2": { label: limitData[1]?.name || "N/A", color: "#5F82FA" }, // Tono intermedio
        "prod-3": { label: limitData[2]?.name || "N/A", color: "#AABFFE" }, // Tono pastel suave
    } satisfies ChartConfig

    return (
        <Card className="flex flex-col border-slate-100 shadow-sm bg-white h-[360px] p-6 justify-between rounded-xl overflow-hidden">
            {/* Cabecera */}
            <div className="space-y-1">
                <CardTitle className="text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center gap-2">
                    <Award className="h-4 w-4 text-amber-500" />
                    Top Productos Más Despachados
                </CardTitle>
                <CardDescription className="text-xs text-slate-500">
                    Volumen de distribución en el período
                </CardDescription>
            </div>

            <CardContent className="flex-1 p-0 flex flex-col justify-center mt-2">
                {data.length === 0 ? (
                    <div className="flex flex-col items-center justify-center h-40 text-slate-400 text-xs font-medium w-full">
                        <span>Sin movimientos registrados</span>
                    </div>
                ) : (
                    <div className="flex flex-row items-center justify-center h-full w-full gap-10">
                        {/* Gráfico Donut */}
                        <ChartContainer
                            config={chartConfig}
                            className="w-full max-w-[200px] aspect-square"
                        >
                            <PieChart>
                                <ChartTooltip
                                    cursor={false}
                                    content={<ChartTooltipContent hideLabel />}
                                />
                                <Pie
                                    data={chartData}
                                    dataKey="qty"
                                    nameKey="product"
                                    innerRadius={65}
                                    outerRadius={100}
                                    strokeWidth={5}
                                    stroke="#ffffff"
                                >
                                    <Label
                                        content={({ viewBox }) => {
                                            if (viewBox && "cx" in viewBox && "cy" in viewBox) {
                                                return (
                                                    <text x={viewBox.cx} y={viewBox.cy} textAnchor="middle" dominantBaseline="middle">
                                                        <tspan x={viewBox.cx} y={viewBox.cy - 2} className="fill-slate-900 text-xl font-bold tracking-tight font-mono">
                                                            {totalUnits.toLocaleString('es-PE')}
                                                        </tspan>
                                                        <tspan x={viewBox.cx} y={(viewBox.cy || 0) + 16} className="fill-slate-400 text-[10px] font-bold uppercase tracking-wide">
                                                            Unidades
                                                        </tspan>
                                                    </text>
                                                )
                                            }

                                            return null
                                        }}
                                    />
                                </Pie>
                            </PieChart>
                        </ChartContainer>

                        {/* Leyenda Lateral Dinámica de Alta Fidelidad */}
                        <div className="flex-1 flex flex-col gap-3 max-w-[240px] justify-center">
                            {chartData.map((item, index) => {
                                const configKey = `prod-${index + 1}` as keyof typeof chartConfig
                                const percentage = totalUnits > 0 ? ((item.qty / totalUnits) * 100).toFixed(1) : 0
                                const color = (chartConfig[configKey] as { color?: string })?.color ?? '#ccc'

                                return (
                                    <div key={item.product} className="flex items-center justify-between text-xs gap-2">
                                        <div className="flex items-center gap-2 min-w-0">
                                            <div
                                                className="w-2.5 h-2.5 rounded-[4px] shrink-0 border"
                                                style={{
                                                    backgroundColor: color,
                                                    borderColor: color,
                                                }}
                                            />
                                            <span className="text-slate-700 font-semibold truncate" title={item.product}>
                                                {item.product}
                                            </span>
                                        </div>
                                        <span className="font-bold text-slate-900 font-mono text-right shrink-0 pl-2">
                                            {percentage}%
                                        </span>
                                    </div>
                                )
                            })}
                        </div>
                    </div>
                )}
            </CardContent>
        </Card>
    )
}