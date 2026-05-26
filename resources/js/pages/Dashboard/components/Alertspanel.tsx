import { router } from '@inertiajs/react'
import { AlertTriangle, CalendarX, Clock, ArrowRight } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import type { Product, Batch, StockMovement } from '@/types'

interface Props {
    lowStockProducts: Product[]
    expiringBatches: Batch[]
    recentMovements: StockMovement[]
}

const MOVEMENT_TYPE_CONFIG: Record<string, { label: string; color: string }> = {
    entry: { label: 'Ingreso', color: 'text-green-600' },
    exit: { label: 'Venta', color: 'text-red-600' },
    transfer: { label: 'Transf.', color: 'text-blue-600' },
    loss: { label: 'Merma', color: 'text-orange-600' },
    expired: { label: 'Venc.', color: 'text-red-600' },
    adjustment: { label: 'Ajuste', color: 'text-gray-600' },
}

export function AlertsPanel({ lowStockProducts, expiringBatches, recentMovements }: Props) {
    function getDaysUntil(date: string) {
        return Math.ceil(
            (new Date(date).getTime() - new Date().setHours(0, 0, 0, 0)) / (1000 * 60 * 60 * 24)
        )
    }

    return (
        <Card className="h-full flex flex-col">
            <CardHeader className="pb-2">
                <CardTitle className="text-sm font-semibold">Alertas y actividad</CardTitle>
            </CardHeader>
            <CardContent className="flex-1 min-h-0">
                <Tabs defaultValue="stock" className="h-full flex flex-col">
                    <TabsList className="grid w-full grid-cols-3 h-8">
                        <TabsTrigger value="stock" className="text-xs gap-1">
                            <AlertTriangle className="h-3 w-3" />
                            Stock
                            {lowStockProducts.length > 0 && (
                                <Badge className="h-4 text-[9px] px-1 bg-amber-500 text-white border-0 ml-1">
                                    {lowStockProducts.length}
                                </Badge>
                            )}
                        </TabsTrigger>
                        <TabsTrigger value="expiring" className="text-xs gap-1">
                            <CalendarX className="h-3 w-3" />
                            Vence
                            {expiringBatches.length > 0 && (
                                <Badge className="h-4 text-[9px] px-1 bg-red-500 text-white border-0 ml-1">
                                    {expiringBatches.length}
                                </Badge>
                            )}
                        </TabsTrigger>
                        <TabsTrigger value="activity" className="text-xs gap-1">
                            <Clock className="h-3 w-3" />
                            Reciente
                        </TabsTrigger>
                    </TabsList>

                    {/* ── Stock bajo ────────────────────────────── */}
                    <TabsContent value="stock" className="flex-1 overflow-y-auto mt-3 space-y-1">
                        {lowStockProducts.length === 0 ? (
                            <p className="text-xs text-gray-400 text-center py-8">
                                ✓ Sin alertas de stock
                            </p>
                        ) : (
                            <>
                                {lowStockProducts.map((product) => {
                                    const isOut = product.current_stock <= 0

                                    return (
                                        <div
                                            key={product.id}
                                            className="flex items-center justify-between py-2 px-2 rounded-lg hover:bg-gray-50 transition-colors"
                                        >
                                            <div className="min-w-0 flex-1">
                                                <p className="text-xs font-medium text-gray-900 truncate">
                                                    {product.name}
                                                </p>
                                                <p className="text-[10px] text-gray-400">
                                                    {product.laboratory?.name}
                                                </p>
                                            </div>
                                            <div className="text-right ml-2 shrink-0">
                                                <p className={`text-sm font-bold ${isOut ? 'text-red-600' : 'text-amber-600'}`}>
                                                    {product.current_stock}
                                                </p>
                                                <p className="text-[10px] text-gray-400">
                                                    mín: {product.min_stock}
                                                </p>
                                            </div>
                                        </div>
                                    )
                                })}
                                <Button
                                    variant="ghost"
                                    size="sm"
                                    className="w-full text-xs text-gray-500 mt-1 gap-1"
                                    onClick={() => router.get('/products', { status: 'low_stock' })}
                                >
                                    Ver todos
                                    <ArrowRight className="h-3 w-3" />
                                </Button>
                            </>
                        )}
                    </TabsContent>

                    {/* ── Próximos a vencer ─────────────────────── */}
                    <TabsContent value="expiring" className="flex-1 overflow-y-auto mt-3 space-y-1">
                        {expiringBatches.length === 0 ? (
                            <p className="text-xs text-gray-400 text-center py-8">
                                ✓ Sin lotes próximos a vencer
                            </p>
                        ) : (
                            <>
                                {expiringBatches.map((batch) => {
                                    const days = getDaysUntil(batch.expiration_date)
                                    const urgent = days <= 7

                                    return (
                                        <div
                                            key={batch.id}
                                            className="flex items-center justify-between py-2 px-2 rounded-lg hover:bg-gray-50 transition-colors"
                                        >
                                            <div className="min-w-0 flex-1">
                                                <p className="text-xs font-medium text-gray-900 truncate">
                                                    {batch.product?.name}
                                                </p>
                                                <p className="text-[10px] font-mono text-gray-400">
                                                    {batch.batch_number}
                                                </p>
                                            </div>
                                            <div className="text-right ml-2 shrink-0">
                                                <Badge
                                                    variant="outline"
                                                    className={`text-[10px] h-5 px-1.5 ${urgent
                                                        ? 'bg-red-50 text-red-700 border-red-200'
                                                        : 'bg-amber-50 text-amber-700 border-amber-200'
                                                        }`}
                                                >
                                                    {days}d
                                                </Badge>
                                                <p className="text-[10px] text-gray-400 mt-0.5">
                                                    {batch.current_quantity} uds
                                                </p>
                                            </div>
                                        </div>
                                    )
                                })}
                                <Button
                                    variant="ghost"
                                    size="sm"
                                    className="w-full text-xs text-gray-500 mt-1 gap-1"
                                    onClick={() => router.get('/batches', { expiring_within: '30' })}
                                >
                                    Ver todos
                                    <ArrowRight className="h-3 w-3" />
                                </Button>
                            </>
                        )}
                    </TabsContent>

                    {/* ── Actividad reciente ────────────────────── */}
                    <TabsContent value="activity" className="flex-1 overflow-y-auto mt-3 space-y-1">
                        {recentMovements.length === 0 ? (
                            <p className="text-xs text-gray-400 text-center py-8">
                                Sin movimientos recientes
                            </p>
                        ) : (
                            recentMovements.map((m) => {
                                const config = MOVEMENT_TYPE_CONFIG[m.type]
                                const isPositive = m.quantity > 0

                                return (
                                    <div
                                        key={m.id}
                                        className="flex items-center gap-2 py-2 px-2 rounded-lg hover:bg-gray-50 transition-colors"
                                    >
                                        <div className={`w-1.5 h-1.5 rounded-full shrink-0 ${isPositive ? 'bg-green-500' : 'bg-red-500'}`} />
                                        <div className="min-w-0 flex-1">
                                            <p className="text-xs font-medium text-gray-900 truncate">
                                                {m.product?.name}
                                            </p>
                                            <p className="text-[10px] text-gray-400">
                                                <span className={config?.color}>{config?.label}</span>
                                                {m.reference && (
                                                    <span className="font-mono ml-1">· {m.reference}</span>
                                                )}
                                            </p>
                                        </div>
                                        <span className={`text-xs font-semibold shrink-0 ${isPositive ? 'text-green-600' : 'text-red-600'}`}>
                                            {isPositive ? '+' : ''}{m.quantity}
                                        </span>
                                    </div>
                                )
                            })
                        )}
                        <Button
                            variant="ghost"
                            size="sm"
                            className="w-full text-xs text-gray-500 mt-1 gap-1"
                            onClick={() => router.get('/stock-movements')}
                        >
                            Ver historial completo
                            <ArrowRight className="h-3 w-3" />
                        </Button>
                    </TabsContent>
                </Tabs>
            </CardContent>
        </Card>
    )
}