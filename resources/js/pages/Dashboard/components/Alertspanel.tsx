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

const MOVEMENT_TYPE_CONFIG: Record<string, { label: string; color: string; bg: string }> = {
    entry: { label: 'Ingreso', color: 'text-emerald-700', bg: 'bg-emerald-50' },
    exit: { label: 'Venta', color: 'text-slate-700', bg: 'bg-slate-100' },
    transfer: { label: 'Transf.', color: 'text-blue-700', bg: 'bg-blue-50' },
    loss: { label: 'Merma', color: 'text-amber-700', bg: 'bg-amber-50' },
    expired: { label: 'Venc.', color: 'text-rose-700', bg: 'bg-rose-50' },
    adjustment: { label: 'Ajuste', color: 'text-slate-600', bg: 'bg-slate-50' },
}

export function AlertsPanel({ lowStockProducts, expiringBatches, recentMovements }: Props) {
    function getDaysUntil(date: string) {
        return Math.ceil(
            (new Date(date).getTime() - new Date().setHours(0, 0, 0, 0)) / (1000 * 60 * 60 * 24)
        )
    }

    return (
        <Card className="border-slate-100 shadow-sm bg-white h-[440px] flex flex-col">
            <CardHeader className="pb-3">
                <CardTitle className="text-xs font-bold uppercase tracking-wider text-slate-400">
                    Centro de Actividad y Alertas
                </CardTitle>
            </CardHeader>
            <CardContent className="flex-1 min-h-0 pb-4">
                <Tabs defaultValue="stock" className="h-full flex flex-col">
                    <TabsList className="grid w-full grid-cols-3 h-9 bg-slate-100/80 p-1 rounded-xl">
                        <TabsTrigger value="stock" className="text-xs font-semibold rounded-lg data-[state=active]:bg-white data-[state=active]:text-slate-900 gap-1.5 transition-all">
                            <AlertTriangle className="h-3.5 w-3.5 text-amber-500" />
                            Inventario
                            {lowStockProducts.length > 0 && (
                                <span className="ml-1 px-1.5 py-0.5 text-[10px] font-bold bg-amber-500 text-white rounded-md">
                                    {lowStockProducts.length}
                                </span>
                            )}
                        </TabsTrigger>
                        <TabsTrigger value="expiring" className="text-xs font-semibold rounded-lg data-[state=active]:bg-white data-[state=active]:text-slate-900 gap-1.5 transition-all">
                            <CalendarX className="h-3.5 w-3.5 text-rose-500" />
                            Vencimientos
                            {expiringBatches.length > 0 && (
                                <span className="ml-1 px-1.5 py-0.5 text-[10px] font-bold bg-rose-500 text-white rounded-md">
                                    {expiringBatches.length}
                                </span>
                            )}
                        </TabsTrigger>
                        <TabsTrigger value="activity" className="text-xs font-semibold rounded-lg data-[state=active]:bg-white data-[state=active]:text-slate-900 gap-1.5 transition-all">
                            <Clock className="h-3.5 w-3.5 text-[#2C4174]" />
                            Kardex Reciente
                        </TabsTrigger>
                    </TabsList>

                    {/* ── Stock Bajo ────────────────────────────── */}
                    <TabsContent value="stock" className="flex-1 overflow-y-auto mt-4 space-y-1 pr-1 custom-scrollbar">
                        {lowStockProducts.length === 0 ? (
                            <div className="flex flex-col items-center justify-center py-16 text-slate-400 text-xs">
                                <span>✓ Niveles de stock en perfecto estado</span>
                            </div>
                        ) : (
                            <div className="flex flex-col h-full justify-between">
                                <div className="space-y-1">
                                    {lowStockProducts.map((product) => {
                                        const isOut = product.current_stock <= 0

                                        return (
                                            <div
                                                key={product.id}
                                                className="flex items-center justify-between py-2.5 px-3 rounded-xl border border-transparent hover:border-slate-100 hover:bg-slate-50/60 transition-all duration-150"
                                            >
                                                <div className="min-w-0 flex-1">
                                                    <p className="text-xs font-semibold text-slate-800 truncate">
                                                        {product.name}
                                                    </p>
                                                    <p className="text-[10px] font-medium text-slate-400 mt-0.5">
                                                        {product.laboratory?.name || 'Laboratorio N/A'}
                                                    </p>
                                                </div>
                                                <div className="text-right ml-4 shrink-0">
                                                    <p className={`text-sm font-bold tracking-tight ${isOut ? 'text-rose-600' : 'text-amber-600'}`}>
                                                        {product.current_stock} unds
                                                    </p>
                                                    <p className="text-[10px] font-medium text-slate-400">
                                                        Mín: {product.min_stock}
                                                    </p>
                                                </div>
                                            </div>
                                        )
                                    })}
                                </div>
                                <Button
                                    variant="ghost"
                                    size="sm"
                                    className="w-full text-xs font-semibold text-[#2C4174] hover:text-[#1e2e55] hover:bg-slate-50 mt-3 gap-1 rounded-xl py-5"
                                    onClick={() => router.get('/products', { status: 'low_stock' })}
                                >
                                    Ver reporte de stock completo
                                    <ArrowRight className="h-3.5 w-3.5" />
                                </Button>
                            </div>
                        )}
                    </TabsContent>

                    {/* ── Próximos a Vencer ─────────────────────── */}
                    <TabsContent value="expiring" className="flex-1 overflow-y-auto mt-4 space-y-1 pr-1 custom-scrollbar">
                        {expiringBatches.length === 0 ? (
                            <div className="flex flex-col items-center justify-center py-16 text-slate-400 text-xs">
                                <span>✓ No hay alertas críticas de vencimiento</span>
                            </div>
                        ) : (
                            <div className="flex flex-col h-full justify-between">
                                <div className="space-y-1">
                                    {expiringBatches.map((batch) => {
                                        const days = getDaysUntil(batch.expiration_date)
                                        const urgent = days <= 7

                                        return (
                                            <div
                                                key={batch.id}
                                                className="flex items-center justify-between py-2.5 px-3 rounded-xl border border-transparent hover:border-slate-100 hover:bg-slate-50/60 transition-all duration-150"
                                            >
                                                <div className="min-w-0 flex-1">
                                                    <p className="text-xs font-semibold text-slate-800 truncate">
                                                        {batch.product?.name}
                                                    </p>
                                                    <p className="text-[10px] font-mono font-medium text-slate-400 mt-0.5">
                                                        Lote: {batch.batch_number}
                                                    </p>
                                                </div>
                                                <div className="text-right ml-4 shrink-0 flex items-center gap-3">
                                                    <span className="text-[11px] font-medium text-slate-400">
                                                        {batch.current_quantity} uds
                                                    </span>
                                                    <Badge
                                                        variant="outline"
                                                        className={`text-[10px] font-bold h-5 px-2 rounded-md ${urgent
                                                            ? 'bg-rose-50 text-rose-700 border-rose-200'
                                                            : 'bg-amber-50 text-amber-700 border-amber-200'
                                                            }`}
                                                    >
                                                        {days <= 0 ? 'Vencido' : `${days} días`}
                                                    </Badge>
                                                </div>
                                            </div>
                                        )
                                    })}
                                </div>
                                <Button
                                    variant="ghost"
                                    size="sm"
                                    className="w-full text-xs font-semibold text-[#2C4174] hover:text-[#1e2e55] hover:bg-slate-50 mt-3 gap-1 rounded-xl py-5"
                                    onClick={() => router.get('/batches', { expiring_within: '30' })}
                                >
                                    Ver trazabilidad de lotes
                                    <ArrowRight className="h-3.5 w-3.5" />
                                </Button>
                            </div>
                        )}
                    </TabsContent>

                    {/* ── Actividad Reciente (Kardex) ────────────────────── */}
                    <TabsContent value="activity" className="flex-1 overflow-y-auto mt-4 space-y-1 pr-1 custom-scrollbar">
                        {recentMovements.length === 0 ? (
                            <div className="flex flex-col items-center justify-center py-16 text-slate-400 text-xs">
                                <span>No se registran movimientos hoy</span>
                            </div>
                        ) : (
                            <div className="flex flex-col h-full justify-between">
                                <div className="space-y-1">
                                    {recentMovements.map((m) => {
                                        const config = MOVEMENT_TYPE_CONFIG[m.type]
                                        const isPositive = m.quantity > 0

                                        return (
                                            <div
                                                key={m.id}
                                                className="flex items-center gap-3 py-2.5 px-3 rounded-xl hover:bg-slate-50/60 transition-all duration-150"
                                            >
                                                <div className={`w-2 h-2 rounded-full shrink-0 ${isPositive ? 'bg-emerald-500' : 'bg-rose-400'}`} />
                                                <div className="min-w-0 flex-1">
                                                    <p className="text-xs font-semibold text-slate-800 truncate">
                                                        {m.product?.name}
                                                    </p>
                                                    <div className="flex items-center gap-1.5 text-[10px] font-medium text-slate-400 mt-0.5">
                                                        <span className={`px-1.5 py-0.5 rounded ${config?.bg} ${config?.color} text-[9px] font-bold`}>
                                                            {config?.label || 'Mención'}
                                                        </span>
                                                        {m.reference && (
                                                            <span className="font-mono text-slate-400 truncate">· Ref: {m.reference}</span>
                                                        )}
                                                    </div>
                                                </div>
                                                <span className={`text-sm font-bold tracking-tight shrink-0 ${isPositive ? 'text-emerald-600' : 'text-rose-600'}`}>
                                                    {isPositive ? '+' : ''}{m.quantity}
                                                </span>
                                            </div>
                                        )
                                    })}
                                </div>
                                <Button
                                    variant="ghost"
                                    size="sm"
                                    className="w-full text-xs font-semibold text-[#2C4174] hover:text-[#1e2e55] hover:bg-slate-50 mt-3 gap-1 rounded-xl py-5"
                                    onClick={() => router.get('/stock-movements')}
                                >
                                    Ver historial completo de movimientos
                                    <ArrowRight className="h-3.5 w-3.5" />
                                </Button>
                            </div>
                        )}
                    </TabsContent>
                </Tabs>
            </CardContent>
        </Card>
    )
} 