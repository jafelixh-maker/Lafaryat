"use client"

import { AlertTriangle, TrendingUp } from "lucide-react"
import { Bar, BarChart, XAxis, YAxis, Cell } from "recharts"
import { Card, CardContent, CardDescription, CardFooter, CardTitle } from "@/components/ui/card"
import { ChartContainer, ChartTooltip, ChartTooltipContent } from "@/components/ui/chart"
import type { ChartConfig } from "@/components/ui/chart"

interface Props {
    data: { name: string; stock: number; min: number }[]
}

const chartConfig = {
    stock: {
        label: "Stock Actual",
        color: "#2C4174",
    },
} satisfies ChartConfig

export function CriticalStockChart({ data }: Props) {
    const limitData = data.slice(0, 5)

    return (
        <Card className="flex flex-col border-slate-100 shadow-sm bg-white h-[360px] p-6 justify-between">
            {/* Header Limpio */}
            <div className="space-y-1">
                <CardTitle className="text-sm font-bold tracking-tight text-slate-900 flex items-center gap-2">
                    <AlertTriangle className="h-4 w-4 text-amber-500" />
                    Monitoreo de Stock Crítico
                </CardTitle>
                <CardDescription className="text-xs text-slate-500">
                    Niveles actuales de inventario frente al stock mínimo
                </CardDescription>
            </div>

            {/* Área de Gráfico Optimizada */}
            <CardContent className="flex-1 p-0 flex items-center mt-2 justify-center">
                {limitData.length === 0 ? (
                    <div className="flex items-center justify-center h-40 text-slate-400 text-xs font-medium w-full">
                        ✓ Todos los productos tienen stock suficiente
                    </div>
                ) : (
                    <ChartContainer config={chartConfig} className="w-full max-h-[160px]">
                        <BarChart
                            accessibilityLayer
                            data={limitData}
                            layout="vertical"
                            margin={{
                                left: 10,  // Cambiado a positivo para dar holgura al texto
                                right: 10,
                                top: 0,
                                bottom: 0
                            }}
                        >
                            {/* Ocultamos XAxis */}
                            <XAxis type="number" dataKey="stock" hide />

                            {/* YAxis calibrado con ancho dinámico seguro */}
                            <YAxis
                                dataKey="name"
                                type="category"
                                tickLine={false}
                                tickMargin={8}
                                axisLine={false}
                                width={85} // Reservamos 85px fijos para que el texto nunca se superponga o colapse
                                tick={{ fill: '#475569', fontSize: 12, fontWeight: 500 }}
                                tickFormatter={(value) => value.length > 12 ? `${value.slice(0, 12)}...` : value}
                            />

                            <ChartTooltip
                                cursor={false}
                                content={<ChartTooltipContent hideLabel />}
                            />

                            {/* Barras estilizadas tipo píldora con color de tu paleta */}
                            <Bar dataKey="stock" radius={4} maxBarSize={12}>
                                {limitData.map((item, index) => {
                                    let barColor = "#2C4174" // Azul Corporativo Dominante

                                    if (item.stock <= 0) {
                                        barColor = "#E11D48" // Rose 600 (Peligro crítico)
                                    } else if (item.stock <= item.min) {
                                        barColor = "#F59E0B" // Ámbar Premium para advertencias
                                    }

                                    return <Cell key={`cell-${index}`} fill={barColor} />
                                })}
                            </Bar>
                        </BarChart>
                    </ChartContainer>
                )}
            </CardContent>

            {/* Footer con Tendencias */}
            <CardFooter className="flex-col items-start gap-1 p-0 pt-4 border-t border-slate-50">
                <div className="flex gap-2 items-center text-xs leading-none font-semibold text-slate-900">
                    Niveles críticos detectados <TrendingUp className="h-3.5 w-3.5 text-amber-500" />
                </div>
                <div className="leading-none text-slate-400 text-[11px] font-medium">
                    Se muestran los productos con existencias próximas o inferiores al mínimo.
                </div>
            </CardFooter>
        </Card>
    )
}