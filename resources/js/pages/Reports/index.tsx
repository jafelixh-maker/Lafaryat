import { Head } from '@inertiajs/react'
import {
    FileSpreadsheet, FileText, Package,
    ClipboardList, CalendarX,
} from 'lucide-react'
import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
    Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@/components/ui/select'
import type { SelectOption, PageProps } from '@/types'

interface Props extends PageProps {
    products: SelectOption[]
}

const MOVEMENT_TYPES = [
    { value: 'entry', label: 'Ingreso' },
    { value: 'exit', label: 'Venta' },
    { value: 'transfer', label: 'Transferencia' },
    { value: 'loss', label: 'Merma' },
    { value: 'expired', label: 'Baja por vencimiento' },
    { value: 'adjustment', label: 'Ajuste' },
]

const EXPIRING_DAYS = [
    { value: '30', label: '30 días' },
    { value: '60', label: '60 días' },
    { value: '90', label: '90 días' },
]

export default function ReportsIndex({ products }: Props) {
    // ── Filtros Kardex ─────────────────────────────────────────────
    const [kardexFilters, setKardexFilters] = useState({
        product_id: '',
        type: '',
        date_from: '',
        date_to: '',
    })

    // ── Filtros lotes por vencer ───────────────────────────────────
    const [expiringDays, setExpiringDays] = useState('90')

    function buildQuery(params: Record<string, string>): string {
        const filtered = Object.entries(params)
            .filter(([, v]) => v !== '' && v !== 'all')
            .map(([k, v]) => `${k}=${encodeURIComponent(v)}`)

        return filtered.length ? '?' + filtered.join('&') : ''
    }

    function downloadReport(url: string) {
        window.location.href = url
    }

    return (
        <>
            <Head title="Reportes" />

            <div className="flex flex-col gap-6 p-6">
                <div>
                    <h1 className="text-2xl font-bold text-gray-900">Reportes</h1>
                    <p className="text-sm text-gray-500 mt-1">
                        Exporta reportes en PDF o Excel
                    </p>
                </div>

                {/* ── Reporte de Stock ───────────────────────────── */}
                <Card>
                    <CardHeader>
                        <CardTitle className="flex items-center gap-2 text-base">
                            <Package className="h-5 w-5 text-blue-600" />
                            Stock actual
                        </CardTitle>
                        <CardDescription>
                            Lista completa de productos con su stock actual, mínimo y precios
                        </CardDescription>
                    </CardHeader>
                    <CardContent>
                        <div className="flex items-center gap-3">
                            <Button
                                variant="outline"
                                className="gap-2"
                                onClick={() => downloadReport('/reports/stock/pdf')}
                            >
                                <FileText className="h-4 w-4 text-red-600" />
                                Exportar PDF
                            </Button>
                            <Button
                                variant="outline"
                                className="gap-2"
                                onClick={() => downloadReport('/reports/stock/excel')}
                            >
                                <FileSpreadsheet className="h-4 w-4 text-green-600" />
                                Exportar Excel
                            </Button>
                        </div>
                    </CardContent>
                </Card>

                {/* ── Kardex ────────────────────────────────────── */}
                <Card>
                    <CardHeader>
                        <CardTitle className="flex items-center gap-2 text-base">
                            <ClipboardList className="h-5 w-5 text-blue-600" />
                            Kardex — Historial de movimientos
                        </CardTitle>
                        <CardDescription>
                            Filtra y exporta el historial de ingresos, salidas y ajustes
                        </CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        <div className="grid grid-cols-2 gap-3">
                            {/* Producto */}
                            <div className="space-y-1.5">
                                <Label>Producto</Label>
                                <Select
                                    value={kardexFilters.product_id || 'all'}
                                    onValueChange={(v) => setKardexFilters({
                                        ...kardexFilters,
                                        product_id: v === 'all' ? '' : v,
                                    })}
                                >
                                    <SelectTrigger>
                                        <SelectValue placeholder="Todos los productos" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="all">Todos los productos</SelectItem>
                                        {products.map((p) => (
                                            <SelectItem key={p.id} value={p.id.toString()}>
                                                {p.name}
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            </div>

                            {/* Tipo */}
                            <div className="space-y-1.5">
                                <Label>Tipo de movimiento</Label>
                                <Select
                                    value={kardexFilters.type || 'all'}
                                    onValueChange={(v) => setKardexFilters({
                                        ...kardexFilters,
                                        type: v === 'all' ? '' : v,
                                    })}
                                >
                                    <SelectTrigger>
                                        <SelectValue placeholder="Todos los tipos" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="all">Todos los tipos</SelectItem>
                                        {MOVEMENT_TYPES.map((t) => (
                                            <SelectItem key={t.value} value={t.value}>
                                                {t.label}
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            </div>

                            {/* Fecha desde */}
                            <div className="space-y-1.5">
                                <Label>Fecha desde</Label>
                                <Input
                                    type="date"
                                    value={kardexFilters.date_from}
                                    onChange={(e) => setKardexFilters({
                                        ...kardexFilters,
                                        date_from: e.target.value,
                                    })}
                                />
                            </div>

                            {/* Fecha hasta */}
                            <div className="space-y-1.5">
                                <Label>Fecha hasta</Label>
                                <Input
                                    type="date"
                                    value={kardexFilters.date_to}
                                    onChange={(e) => setKardexFilters({
                                        ...kardexFilters,
                                        date_to: e.target.value,
                                    })}
                                />
                            </div>
                        </div>

                        <div className="flex items-center gap-3 pt-1">
                            <Button
                                variant="outline"
                                className="gap-2"
                                onClick={() => downloadReport(
                                    '/reports/kardex/pdf' + buildQuery(kardexFilters)
                                )}
                            >
                                <FileText className="h-4 w-4 text-red-600" />
                                Exportar PDF
                            </Button>
                            <Button
                                variant="outline"
                                className="gap-2"
                                onClick={() => downloadReport(
                                    '/reports/kardex/excel' + buildQuery(kardexFilters)
                                )}
                            >
                                <FileSpreadsheet className="h-4 w-4 text-green-600" />
                                Exportar Excel
                            </Button>
                        </div>
                    </CardContent>
                </Card>

                {/* ── Lotes por vencer ──────────────────────────── */}
                <Card>
                    <CardHeader>
                        <CardTitle className="flex items-center gap-2 text-base">
                            <CalendarX className="h-5 w-5 text-red-600" />
                            Lotes próximos a vencer
                        </CardTitle>
                        <CardDescription>
                            Exporta los lotes que vencen dentro del período seleccionado
                        </CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        <div className="w-48 space-y-1.5">
                            <Label>Vencen en los próximos</Label>
                            <Select
                                value={expiringDays}
                                onValueChange={setExpiringDays}
                            >
                                <SelectTrigger>
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                    {EXPIRING_DAYS.map((d) => (
                                        <SelectItem key={d.value} value={d.value}>
                                            {d.label}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>

                        <div className="flex items-center gap-3">
                            <Button
                                variant="outline"
                                className="gap-2"
                                onClick={() => downloadReport(
                                    `/reports/expiring/pdf?days=${expiringDays}`
                                )}
                            >
                                <FileText className="h-4 w-4 text-red-600" />
                                Exportar PDF
                            </Button>
                            <Button
                                variant="outline"
                                className="gap-2"
                                onClick={() => downloadReport(
                                    `/reports/expiring/excel?days=${expiringDays}`
                                )}
                            >
                                <FileSpreadsheet className="h-4 w-4 text-green-600" />
                                Exportar Excel
                            </Button>
                        </div>
                    </CardContent>
                </Card>
            </div>
        </>
    )
}