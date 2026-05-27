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
    const limitData = React.useMemo(() => data.slice(0, 3), [data]) // Top 3 para un ajuste perfecto de espacio

    const totalUnits = React.useMemo(() => {
        return limitData.reduce((acc, curr) => acc + curr.qty, 0)
    }, [limitData])

    const chartData = limitData.map((item, index) => ({
        product: item.name,
        qty: item.qty,
        fill: `var(--color-prod-${index + 1})`
    }))

    const chartConfig = {
        qty: { label: "Unidades" },
        "prod-1": { label: limitData[0]?.name || "N/A", color: "#2C4174" },
        "prod-2": { label: limitData[1]?.name || "N/A", color: "#475D96" },
        "prod-3": { label: limitData[2]?.name || "N/A", color: "#8B9FD5" },
    } satisfies ChartConfig

    return (
        <Card className="flex flex-col border-slate-100 shadow-sm bg-white h-[360px] p-6 justify-between">
            {/* Header sin bordes ni fondos raros, limpio */}
            <div className="space-y-1">
                <CardTitle className="text-sm font-bold tracking-tight text-slate-900 flex items-center gap-2">
                    <Award className="h-4 w-4 text-amber-500" />
                    Top Productos Más Despachados
                </CardTitle>
                <CardDescription className="text-xs text-slate-500">
                    Volumen de distribución en el período
                </CardDescription>
            </div>

            <CardContent className="flex-1 p-0 flex flex-col justify-center">
                {data.length === 0 ? (
                    <div className="flex items-center justify-center h-40 text-slate-400 text-xs font-medium w-full">
                        Sin movimientos registrados
                    </div>
                ) : (
                    <div className="flex flex-row items-center justify-center h-full  w-full gap-4">
                        {/* Gráfico Circular Centrado */}
                        <ChartContainer
                            config={chartConfig}
                            className="w-80 aspect-square p-0! m-0! max-h-[200px]"
                        >
                            <PieChart className="">
                                <ChartTooltip
                                    cursor={false}
                                    content={<ChartTooltipContent hideLabel />}
                                />
                                <Pie
                                    data={chartData}
                                    dataKey="qty"
                                    nameKey="product"
                                    innerRadius={60}
                                    outerRadius={100}
                                    strokeWidth={6}
                                    stroke="#ffffff"
                                >
                                    <Label
                                        content={({ viewBox }) => {
                                            if (viewBox && "cx" in viewBox && "cy" in viewBox) {
                                                return (
                                                    <text x={viewBox.cx} y={viewBox.cy} textAnchor="middle" dominantBaseline="middle">
                                                        <tspan x={viewBox.cx} y={viewBox.cy - 4} className="fill-slate-900 text-2xl font-bold tracking-tight">
                                                            {totalUnits.toLocaleString()}
                                                        </tspan>
                                                        <tspan x={viewBox.cx} y={(viewBox.cy || 0) + 16} className="fill-slate-500 text-xs font-normal">
                                                            Total unidades
                                                        </tspan>
                                                    </text>
                                                )
                                            }
                                        }}
                                    />
                                </Pie>
                            </PieChart>
                        </ChartContainer>

                        {/* Leyenda Vertical Inferior (Idéntica a la Imagen 1) */}
                        <div className="w-full flex flex-col gap-2 px-2 max-w-[240px] justify-center">
                            {chartData.map((item, index) => {
                                const configKey = `prod-${index + 1}` as keyof typeof chartConfig
                                const percentage = totalUnits > 0 ? ((item.qty / totalUnits) * 100).toFixed(1) : 0

                                return (
                                    <div key={item.product} className="flex items-center justify-start text-xs">
                                        <div className="flex items-center gap-2 min-w-0">
                                            <div
                                                className="w-3 h-3 rounded-[3px] shrink-0 border border-current opacity-90"
                                                // Opción 1 — optional chaining con fallback (más simple)
                                                style={{
                                                    backgroundColor: (chartConfig[configKey] as { color?: string })?.color ?? 'transparent',
                                                    borderColor: (chartConfig[configKey] as { color?: string })?.color ?? '#ccc',
                                                }} />
                                            <span className="text-slate-700 font-normal truncate">
                                                {item.product}
                                            </span>
                                        </div>
                                        <span className="font-semibold text-slate-900 pl-4">{percentage}%</span>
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