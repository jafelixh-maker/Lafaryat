"use client"

import { router } from '@inertiajs/react'
import { AlertTriangle, CalendarX, Clock, ArrowRight, Package } from 'lucide-react'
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
    entry: { label: 'Ingreso', color: 'text-emerald-700', bg: 'bg-emerald-50 border-emerald-100' },
    exit: { label: 'Salida', color: 'text-slate-700', bg: 'bg-slate-100 border-slate-200/60' },
    transfer: { label: 'Transf.', color: 'text-blue-700', bg: 'bg-blue-50 border-blue-100' },
    loss: { label: 'Merma', color: 'text-amber-700', bg: 'bg-amber-50 border-amber-100' },
    expired: { label: 'Venc.', color: 'text-rose-700', bg: 'bg-rose-50 border-rose-100' },
    adjustment: { label: 'Ajuste', color: 'text-slate-600', bg: 'bg-slate-50 border-slate-150' },
}

export function AlertsPanel({ lowStockProducts, expiringBatches, recentMovements }: Props) {
    function getDaysUntil(date: string) {
        return Math.ceil(
            (new Date(date + 'T00:00:00').getTime() - new Date().setHours(0, 0, 0, 0)) / (1000 * 60 * 60 * 24)
        )
    }

    return (
        <Card className="border-slate-100 shadow-sm bg-white h-[360px] gap-2 flex flex-col rounded-xl overflow-hidden">
            {/* Cabecera del Panel Fija */}
            <CardHeader className="border-b border-slate-50 shrink-0 pb-0!">
                <CardTitle className="text-sm font-semibold text-[#003a5c] p-0! m-0! flex items-center gap-2">
                    Centro de Actividad y Alertas
                </CardTitle>
            </CardHeader>

            {/* Contenedor con Flex-1 para ocupar el espacio restante de la Card */}
            <CardContent className="flex-1 flex flex-col min-h-0 ">
                <Tabs defaultValue="activity" className="flex-1 flex flex-col min-h-0">
                    {/* Barra de Navegación de Pestañas Fija */}
                    <TabsList className="grid w-full grid-cols-3 h-10 bg-slate-100/80 dark:bg-[#0d1822] p-1 rounded-xl shrink-0">
                        <TabsTrigger value="stock" className="text-xs font-bold rounded-lg data-[state=active]:bg-white data-[state=active]:text-slate-900 dark:data-[state=active]:bg-[#1f78ad] dark:data-[state=active]:text-white dark:text-slate-400 data-[state=active]:shadow-sm gap-1.5 transition-all cursor-pointer">
                            Stock
                            {lowStockProducts.length > 0 && (
                                <span className="ml-0.5 px-1.5 py-0.5 text-[9px] font-semibold bg-amber-500 text-white rounded-md">
                                    {lowStockProducts.length}
                                </span>
                            )}
                        </TabsTrigger>
                        <TabsTrigger value="expiring" className="text-xs font-bold rounded-lg data-[state=active]:bg-white data-[state=active]:text-slate-900 dark:data-[state=active]:bg-[#1f78ad] dark:data-[state=active]:text-white dark:text-slate-400 data-[state=active]:shadow-sm gap-1.5 transition-all cursor-pointer">
                            Vence
                            {expiringBatches.length > 0 && (
                                <span className="ml-0.5 px-1.5 py-0.5 text-[9px] font-semibold bg-rose-500 text-white rounded-md">
                                    {expiringBatches.length}
                                </span>
                            )}
                        </TabsTrigger>
                        <TabsTrigger value="activity" className="text-xs font-bold rounded-lg data-[state=active]:bg-white data-[state=active]:text-slate-900 dark:data-[state=active]:bg-[#1f78ad] dark:data-[state=active]:text-white dark:text-slate-400 data-[state=active]:shadow-sm gap-1.5 transition-all cursor-pointer">
                            Kardex
                        </TabsTrigger>
                    </TabsList>

                    {/* ── CONTENIDO: Stock Bajo u Agotado ── */}
                    <TabsContent value="stock" className="flex-1 flex flex-col min-h-0 mt-3 focus-visible:ring-0">
                        {lowStockProducts.length === 0 ? (
                            <div className="flex-1 flex flex-col items-center justify-center text-slate-400 text-xs">
                                <Package className="h-8 w-8 text-slate-300 stroke-1 mb-2" />
                                <span className="font-medium text-slate-400">Niveles de stock en perfecto estado</span>
                            </div>
                        ) : (
                            <div className="flex-1 flex flex-col min-h-0 justify-between">
                                {/* Contenedor con Scroll dedicado */}
                                <div className="flex-1 overflow-y-auto space-y-1 pr-1 custom-scrollbar">
                                    {lowStockProducts.map((product) => {
                                        const isOut = product.current_stock <= 0

                                        return (
                                            <div
                                                key={product.id}
                                                className="flex items-center justify-between py-2 px-2.5 rounded-xl border border-transparent hover:border-slate-100 hover:bg-slate-50/60 transition-all"
                                            >
                                                <div className="min-w-0 flex-1">
                                                    <p className="text-xs font-bold text-slate-800 truncate">{product.name}</p>
                                                    <p className="text-[10px] font-semibold text-slate-400 mt-0.5 truncate">
                                                        {product.laboratory?.name || 'Firma no especificada'}
                                                    </p>
                                                </div>
                                                <div className="text-right ml-4 shrink-0">
                                                    <p className={`text-xs font-semibold tracking-tight ${isOut ? 'text-rose-600' : 'text-amber-600'}`}>
                                                        {product.current_stock} uds.
                                                    </p>
                                                    <p className="text-[10px] font-bold text-slate-400 font-sans">
                                                        mín: {product.min_stock}
                                                    </p>
                                                </div>
                                            </div>
                                        )
                                    })}
                                </div>
                                <Button
                                    variant="ghost"
                                    size="sm"
                                    className="w-full text-xs font-bold text-slate-600 hover:text-primary/90 hover:bg-slate-50 mt-2 gap-1 rounded-xl py-4 shrink-0 border border-slate-100 shadow-sm bg-white"
                                    onClick={() => {
                                        router.get('/products', { status: 'low_stock' })
                                    }}
                                >
                                    Ver Catálogo Completo
                                    <ArrowRight className="h-3.5 w-3.5" />
                                </Button>
                            </div>
                        )}
                    </TabsContent>

                    {/* ── CONTENIDO: Próximos a Vencer ── */}
                    <TabsContent value="expiring" className="flex-1 flex flex-col min-h-0 mt-3 focus-visible:ring-0">
                        {expiringBatches.length === 0 ? (
                            <div className="flex-1 flex flex-col items-center justify-center text-slate-400 text-xs">
                                <CalendarX className="h-8 w-8 text-slate-300 stroke-1 mb-2" />
                                <span className="font-medium text-slate-400">No hay alertas críticas de vencimiento</span>
                            </div>
                        ) : (
                            <div className="flex-1 flex flex-col min-h-0 justify-between">
                                {/* Contenedor con Scroll dedicado */}
                                <div className="flex-1 overflow-y-auto space-y-1 pr-1 custom-scrollbar">
                                    {expiringBatches.map((batch) => {
                                        const days = getDaysUntil(batch.expiration_date ?? '9999-12-31')
                                        const urgent = days <= 7

                                        return (
                                            <div
                                                key={batch.id}
                                                className="flex items-center justify-between py-2 px-2.5 rounded-xl border border-transparent hover:border-slate-100 hover:bg-slate-50/60 transition-all"
                                            >
                                                <div className="min-w-0 flex-1">
                                                    <p className="text-xs font-bold text-slate-800 truncate">{batch.product?.name}</p>
                                                    <p className="text-[10px] font-bold text-slate-400 mt-0.5">
                                                        Lote: {batch.batch_number}
                                                    </p>
                                                </div>
                                                <div className="text-right ml-4 shrink-0 flex items-center gap-2">
                                                    <span className="text-[11px] font-bold text-slate-500">
                                                        {batch.current_quantity} u.
                                                    </span>
                                                    <Badge
                                                        variant="outline"
                                                        className={`text-[9px] font-semibold font-sans h-5 px-1.5 rounded-md uppercase tracking-wider ${urgent ? 'bg-rose-50 text-rose-700 border-rose-200' : 'bg-amber-50 text-amber-700 border-amber-200'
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
                                    className="w-full text-xs font-bold text-slate-600 hover:text-primary/90 hover:bg-slate-50 mt-2 gap-1 rounded-xl py-4 shrink-0 border border-slate-100 shadow-sm bg-white"
                                    onClick={() => {
                                        router.get('/batches', { expiring_within: '30' })
                                    }}
                                >
                                    Ver Monitor de Lotes
                                    <ArrowRight className="h-3.5 w-3.5" />
                                </Button>
                            </div>
                        )}
                    </TabsContent>

                    {/* ── CONTENIDO: Historial de Kardex ── */}
                    <TabsContent value="activity" className="flex-1 flex flex-col min-h-0 mt-3 focus-visible:ring-0">
                        {recentMovements.length === 0 ? (
                            <div className="flex-1 flex flex-col items-center justify-center text-slate-400 text-xs">
                                <Clock className="h-8 w-8 text-slate-300 stroke-1 mb-2" />
                                <span className="font-medium text-slate-400">No se registran transacciones hoy</span>
                            </div>
                        ) : (
                            <div className="flex-1 flex flex-col min-h-0 justify-between">
                                {/* Contenedor con Scroll dedicado */}
                                <div className="flex-1 overflow-y-auto space-y-1 pr-1 custom-scrollbar">
                                    {recentMovements.map((m) => {
                                        const config = MOVEMENT_TYPE_CONFIG[m.type]
                                        const isPositive = m.quantity > 0

                                        return (
                                            <div
                                                key={m.id}
                                                className="flex items-center gap-3 py-2 px-2.5 rounded-xl border border-transparent hover:border-slate-100 hover:bg-slate-50/60 transition-all"
                                            >
                                                <div className={`w-1.5 h-1.5 rounded-full shrink-0 ${isPositive ? 'bg-emerald-500' : 'bg-rose-400'}`} />
                                                <div className="min-w-0 flex-1">
                                                    <p className="text-xs font-bold text-slate-800 truncate">{m.product?.name}</p>
                                                    <div className="flex items-center gap-1.5 text-[10px] font-bold mt-0.5">
                                                        <span className={`px-1 rounded border text-[8px] uppercase tracking-wide font-extrabold ${config?.bg} ${config?.color}`}>
                                                            {config?.label || 'Mov.'}
                                                        </span>
                                                        {m.reference && (
                                                            <span className="text-slate-400 font-medium truncate">Ref: {m.reference}</span>
                                                        )}
                                                    </div>
                                                </div>
                                                <span className={`text-xs font-semibold tracking-tight shrink-0 ${isPositive ? 'text-emerald-600' : 'text-rose-600'}`}>
                                                    {isPositive ? '+' : ''}{m.quantity}
                                                </span>
                                            </div>
                                        )
                                    })}
                                </div>
                                <Button
                                    variant="default"
                                    size="sm"
                                    className="w-full text-xs font-bold text-slate-600 hover:text-primary/90 hover:bg-slate-50 mt-2 gap-1 rounded-xl py-4 shrink-0 border border-slate-100 shadow-sm bg-white"
                                    onClick={() => {
                                        router.get('/stock-movements')
                                    }}
                                >
                                    Ver Historial Completo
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