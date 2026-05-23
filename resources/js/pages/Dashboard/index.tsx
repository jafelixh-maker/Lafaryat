import { Head, router } from '@inertiajs/react'
import {
    Package, AlertTriangle, CalendarX, DollarSign,
} from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import type { PageProps, Product, Batch, StockMovement } from '@/types'

interface Kpis {
    total_products: number
    low_stock_count: number
    out_of_stock_count: number
    expiring_count: number
    entries_this_month: number
    departures_this_month: number
    sales_this_month: number
}

interface Props extends PageProps {
    kpis: Kpis
    lowStockProducts: Product[]
    expiringBatches: Batch[]
    recentMovements: StockMovement[]
}

const MOVEMENT_TYPE_CONFIG: Record<string, { label: string; color: string }> = {
    entry: { label: 'Ingreso', color: 'text-green-600' },
    exit: { label: 'Venta', color: 'text-red-600' },
    transfer: { label: 'Transferencia', color: 'text-blue-600' },
    loss: { label: 'Merma', color: 'text-orange-600' },
    expired: { label: 'Vencimiento', color: 'text-red-600' },
    adjustment: { label: 'Ajuste', color: 'text-gray-600' },
}

export default function Dashboard({ kpis, lowStockProducts, expiringBatches, recentMovements }: Props) {
    const currentMonth = new Date().toLocaleDateString('es-PE', { month: 'long', year: 'numeric' })

    function getDaysUntilExpiration(date: string) {
        return Math.ceil(
            (new Date(date).getTime() - new Date().getTime()) / (1000 * 60 * 60 * 24)
        )
    }

    return (
        <>
            <Head title="Dashboard" />

            <div className="flex flex-col gap-6 p-6">

                {/* ── KPIs ──────────────────────────────────────────── */}
                <div>
                    <h1 className="text-2xl font-bold text-gray-900 mb-1">Dashboard</h1>
                    <p className="text-sm text-gray-500 capitalize">{currentMonth}</p>
                </div>

                <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                    {/* Total productos */}
                    <Card>
                        <CardContent className="pt-6">
                            <div className="flex items-center justify-between">
                                <div>
                                    <p className="text-sm text-gray-500">Total productos</p>
                                    <p className="text-3xl font-bold text-gray-900 mt-1">
                                        {kpis.total_products}
                                    </p>
                                </div>
                                <div className="h-12 w-12 bg-blue-50 rounded-xl flex items-center justify-center">
                                    <Package className="h-6 w-6 text-blue-600" />
                                </div>
                            </div>
                        </CardContent>
                    </Card>

                    {/* Stock bajo */}
                    <Card className={kpis.low_stock_count > 0 ? 'border-amber-200' : ''}>
                        <CardContent className="pt-6">
                            <div className="flex items-center justify-between">
                                <div>
                                    <p className="text-sm text-gray-500">Stock bajo</p>
                                    <p className={`text-3xl font-bold mt-1 ${kpis.low_stock_count > 0 ? 'text-amber-600' : 'text-gray-900'}`}>
                                        {kpis.low_stock_count}
                                    </p>
                                    {kpis.out_of_stock_count > 0 && (
                                        <p className="text-xs text-red-600 mt-0.5">
                                            {kpis.out_of_stock_count} sin stock
                                        </p>
                                    )}
                                </div>
                                <div className={`h-12 w-12 rounded-xl flex items-center justify-center ${kpis.low_stock_count > 0 ? 'bg-amber-50' : 'bg-gray-50'}`}>
                                    <AlertTriangle className={`h-6 w-6 ${kpis.low_stock_count > 0 ? 'text-amber-600' : 'text-gray-400'}`} />
                                </div>
                            </div>
                        </CardContent>
                    </Card>

                    {/* Lotes por vencer */}
                    <Card className={kpis.expiring_count > 0 ? 'border-red-200' : ''}>
                        <CardContent className="pt-6">
                            <div className="flex items-center justify-between">
                                <div>
                                    <p className="text-sm text-gray-500">Vencen en 30d</p>
                                    <p className={`text-3xl font-bold mt-1 ${kpis.expiring_count > 0 ? 'text-red-600' : 'text-gray-900'}`}>
                                        {kpis.expiring_count}
                                    </p>
                                    <p className="text-xs text-gray-400 mt-0.5">lotes</p>
                                </div>
                                <div className={`h-12 w-12 rounded-xl flex items-center justify-center ${kpis.expiring_count > 0 ? 'bg-red-50' : 'bg-gray-50'}`}>
                                    <CalendarX className={`h-6 w-6 ${kpis.expiring_count > 0 ? 'text-red-600' : 'text-gray-400'}`} />
                                </div>
                            </div>
                        </CardContent>
                    </Card>

                    {/* Ventas del mes */}
                    <Card>
                        <CardContent className="pt-6">
                            <div className="flex items-center justify-between">
                                <div>
                                    <p className="text-sm text-gray-500">Ventas del mes</p>
                                    <p className="text-2xl font-bold text-gray-900 mt-1">
                                        S/ {kpis.sales_this_month.toFixed(2)}
                                    </p>
                                    <p className="text-xs text-gray-400 mt-0.5">
                                        {kpis.departures_this_month} salidas · {kpis.entries_this_month} ingresos
                                    </p>
                                </div>
                                <div className="h-12 w-12 bg-green-50 rounded-xl flex items-center justify-center">
                                    <DollarSign className="h-6 w-6 text-green-600" />
                                </div>
                            </div>
                        </CardContent>
                    </Card>
                </div>

                {/* ── Alertas ────────────────────────────────────────── */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">

                    {/* Stock bajo */}
                    <Card>
                        <CardHeader className="flex flex-row items-center justify-between pb-3">
                            <CardTitle className="text-base flex items-center gap-2">
                                <AlertTriangle className="h-4 w-4 text-amber-500" />
                                Productos con stock bajo
                            </CardTitle>
                            <Button
                                variant="ghost"
                                size="sm"
                                className="text-xs text-gray-500 h-7"
                                onClick={() => router.get('/products?status=low_stock')}
                            >
                                Ver todos
                            </Button>
                        </CardHeader>
                        <CardContent>
                            {lowStockProducts.length === 0 ? (
                                <p className="text-sm text-gray-400 text-center py-6">
                                    ✓ Todos los productos tienen stock suficiente
                                </p>
                            ) : (
                                <div className="space-y-2">
                                    {lowStockProducts.map((product) => {
                                        const isOut = product.current_stock <= 0

                                        return (
                                            <div
                                                key={product.id}
                                                className="flex items-center justify-between py-2 border-b last:border-0"
                                            >
                                                <div>
                                                    <p className="text-sm font-medium text-gray-900">
                                                        {product.name}
                                                    </p>
                                                    <p className="text-xs text-gray-500">
                                                        {product.laboratory?.name}
                                                    </p>
                                                </div>
                                                <div className="text-right">
                                                    <p className={`text-sm font-bold ${isOut ? 'text-red-600' : 'text-amber-600'}`}>
                                                        {product.current_stock}
                                                    </p>
                                                    <p className="text-xs text-gray-400">
                                                        mín: {product.min_stock}
                                                    </p>
                                                </div>
                                            </div>
                                        )
                                    })}
                                </div>
                            )}
                        </CardContent>
                    </Card>

                    {/* Lotes por vencer */}
                    <Card>
                        <CardHeader className="flex flex-row items-center justify-between pb-3">
                            <CardTitle className="text-base flex items-center gap-2">
                                <CalendarX className="h-4 w-4 text-red-500" />
                                Lotes próximos a vencer
                            </CardTitle>
                            <Button
                                variant="ghost"
                                size="sm"
                                className="text-xs text-gray-500 h-7"
                                onClick={() => router.get('/batches?expiring_within=30')}
                            >
                                Ver todos
                            </Button>
                        </CardHeader>
                        <CardContent>
                            {expiringBatches.length === 0 ? (
                                <p className="text-sm text-gray-400 text-center py-6">
                                    ✓ No hay lotes próximos a vencer
                                </p>
                            ) : (
                                <div className="space-y-2">
                                    {expiringBatches.map((batch) => {
                                        const days = getDaysUntilExpiration(batch.expiration_date)
                                        const isUrgent = days <= 7

                                        return (
                                            <div
                                                key={batch.id}
                                                className="flex items-center justify-between py-2 border-b last:border-0"
                                            >
                                                <div>
                                                    <p className="text-sm font-medium text-gray-900">
                                                        {batch.product?.name}
                                                    </p>
                                                    <p className="text-xs text-gray-500 font-mono">
                                                        Lote: {batch.batch_number}
                                                    </p>
                                                </div>
                                                <div className="text-right">
                                                    <Badge
                                                        variant="outline"
                                                        className={`text-xs ${isUrgent ? 'bg-red-50 text-red-700 border-red-200' : 'bg-amber-50 text-amber-700 border-amber-200'}`}
                                                    >
                                                        {days === 0 ? 'Vence hoy' : `${days}d`}
                                                    </Badge>
                                                    <p className="text-xs text-gray-400 mt-0.5">
                                                        {batch.current_quantity} uds
                                                    </p>
                                                </div>
                                            </div>
                                        )
                                    })}
                                </div>
                            )}
                        </CardContent>
                    </Card>
                </div>

                {/* ── Últimos movimientos ───────────────────────────── */}
                <Card>
                    <CardHeader className="flex flex-row items-center justify-between pb-3">
                        <CardTitle className="text-base">Últimos movimientos</CardTitle>
                        <Button
                            variant="ghost"
                            size="sm"
                            className="text-xs text-gray-500 h-7"
                            onClick={() => router.get('/stock-movements')}
                        >
                            Ver historial completo
                        </Button>
                    </CardHeader>
                    <CardContent>
                        {recentMovements.length === 0 ? (
                            <p className="text-sm text-gray-400 text-center py-6">
                                No hay movimientos registrados
                            </p>
                        ) : (
                            <div className="space-y-0">
                                {recentMovements.map((movement) => {
                                    const config = MOVEMENT_TYPE_CONFIG[movement.type]
                                    const isPositive = movement.quantity > 0

                                    return (
                                        <div
                                            key={movement.id}
                                            className="flex items-center justify-between py-2.5 border-b last:border-0"
                                        >
                                            <div className="flex items-center gap-3">
                                                <div className={`w-2 h-2 rounded-full ${isPositive ? 'bg-green-500' : 'bg-red-500'}`} />
                                                <div>
                                                    <p className="text-sm font-medium text-gray-900">
                                                        {movement.product?.name}
                                                    </p>
                                                    <p className="text-xs text-gray-500">
                                                        <span className={config?.color}>
                                                            {config?.label}
                                                        </span>
                                                        {movement.reference && (
                                                            <span className="font-mono ml-1">
                                                                · {movement.reference}
                                                            </span>
                                                        )}
                                                    </p>
                                                </div>
                                            </div>
                                            <div className="text-right">
                                                <p className={`text-sm font-semibold ${isPositive ? 'text-green-600' : 'text-red-600'}`}>
                                                    {isPositive ? '+' : ''}{movement.quantity}
                                                </p>
                                                <p className="text-xs text-gray-400">
                                                    {new Date(movement.moved_at).toLocaleDateString('es-PE')}
                                                </p>
                                            </div>
                                        </div>
                                    )
                                })}
                            </div>
                        )}
                    </CardContent>
                </Card>

            </div>
        </>
    )
}