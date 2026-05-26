import { Award } from 'lucide-react'
import {
    BarChart, Bar, XAxis, YAxis, CartesianGrid,
    Tooltip, ResponsiveContainer,
} from 'recharts'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'

interface Props {
    data: { name: string; qty: number; amount: number }[]
}

function CustomTooltip({ active, payload, label }: any) {
    if (!active || !payload?.length) {
        return null
    }

    return (
        <div className="bg-white border rounded-lg shadow-lg p-3 text-sm">
            <p className="font-semibold text-gray-900 mb-1">{label}</p>
            <p className="text-gray-600">
                Cantidad: <span className="font-medium">{payload[0]?.value} uds</span>
            </p>
            {payload[0]?.payload?.amount !== undefined && (
                <p className="text-gray-500 text-xs">
                    Monto: S/ {payload[0].payload.amount.toFixed(2)}
                </p>
            )}
        </div>
    )
}

export function TopProductsChart({ data }: Props) {
    return (
        <Card>
            <CardHeader className="pb-2">
                <CardTitle className="text-sm font-semibold flex items-center gap-2">
                    <Award className="h-4 w-4 text-amber-600" />
                    Top 10 productos más despachados
                </CardTitle>
            </CardHeader>
            <CardContent>
                {data.length === 0 ? (
                    <div className="flex items-center justify-center h-52 text-gray-400 text-sm">
                        Sin datos en el período seleccionado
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
                            <Bar
                                dataKey="qty"
                                name="qty"
                                fill="#181717"
                                radius={[0, 4, 4, 0]}
                            />
                        </BarChart>
                    </ResponsiveContainer>
                )}
            </CardContent>
        </Card>
    )
}