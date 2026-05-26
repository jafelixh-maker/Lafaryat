import { AlertTriangle } from 'lucide-react'
import {
    BarChart, Bar, XAxis, YAxis, CartesianGrid,
    Tooltip, ResponsiveContainer, Cell,
} from 'recharts'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'

interface Props {
    data: { name: string; stock: number; min: number }[]
}

function CustomTooltip({ active, payload, label }: any) {
    if (!active || !payload?.length) {
        return null
    }

    return (
        <div className="bg-white border rounded-lg shadow-lg p-3 text-sm">
            <p className="font-semibold text-gray-900 mb-1">{label}</p>
            <p className="text-gray-600">
                Stock actual: <span className="font-medium">{payload[0]?.value}</span>
            </p>
            {payload[0]?.payload?.min !== undefined && (
                <p className="text-gray-400 text-xs">
                    Mínimo: {payload[0].payload.min}
                </p>
            )}
        </div>
    )
}

export function CriticalStockChart({ data }: Props) {
    return (
        <Card>
            <CardHeader className="pb-2">
                <CardTitle className="text-sm font-semibold flex items-center gap-2">
                    <AlertTriangle className="h-4 w-4 text-red-500" />
                    Stock crítico de productos
                </CardTitle>
            </CardHeader>
            <CardContent>
                {data.length === 0 ? (
                    <div className="flex items-center justify-center h-52 text-gray-400 text-sm">
                        ✓ Todos los productos tienen stock suficiente
                    </div>
                ) : (
                    <ResponsiveContainer width="100%" height={220}>
                        <BarChart
                            data={data}
                            layout="vertical"
                            margin={{ top: 0, right: 10, left: 10, bottom: 0 }}
                        >
                            <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" horizontal={false} />
                            <XAxis
                                type="number"
                                tick={{ fontSize: 10, fill: '#6b7280' }}
                                tickLine={false}
                                axisLine={false}
                            />
                            <YAxis
                                type="category"
                                dataKey="name"
                                width={110}
                                tick={{ fontSize: 10, fill: '#374151' }}
                                tickLine={false}
                                axisLine={false}
                            />
                            <Tooltip content={<CustomTooltip />} />
                            <Bar dataKey="stock" name="stock" radius={[0, 4, 4, 0]}>
                                {data.map((item, index) => (
                                    <Cell
                                        key={index}
                                        fill={
                                            item.stock <= 0
                                                ? '#ef4444'
                                                : item.stock <= item.min
                                                    ? '#f97316'
                                                    : '#22c55e'
                                        }
                                    />
                                ))}
                            </Bar>
                        </BarChart>
                    </ResponsiveContainer>
                )}
                {data.length > 0 && (
                    <div className="flex items-center gap-4 mt-2 text-xs text-gray-500">
                        <span className="flex items-center gap-1.5">
                            <span className="w-2.5 h-2.5 rounded-sm bg-red-500 inline-block" />
                            Sin stock
                        </span>
                        <span className="flex items-center gap-1.5">
                            <span className="w-2.5 h-2.5 rounded-sm bg-orange-500 inline-block" />
                            Bajo el mínimo
                        </span>
                        <span className="flex items-center gap-1.5">
                            <span className="w-2.5 h-2.5 rounded-sm bg-green-500 inline-block" />
                            Sobre el mínimo
                        </span>
                    </div>
                )}
            </CardContent>
        </Card>
    )
}