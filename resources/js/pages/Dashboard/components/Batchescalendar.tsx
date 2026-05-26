import { router } from '@inertiajs/react'
import { ChevronLeft, ChevronRight, CalendarX } from 'lucide-react'
import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from '@/components/ui/card'
import {
    Tooltip,
    TooltipContent,
    TooltipProvider,
    TooltipTrigger,
} from '@/components/ui/tooltip'

interface CalendarItem {
    date: string
    count: number
    batches: { id: number; batch_number: string; product_name: string; quantity: number }[]
}

interface Props {
    data: CalendarItem[]
}

const DAYS = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb']
const MONTHS = [
    'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
    'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre',
]

export function BatchesCalendar({ data }: Props) {
    const now = new Date()
    const todayStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`

    const [current, setCurrent] = useState({
        year: now.getFullYear(),
        month: now.getMonth(),
    })

    // Construir el mapa normalizando fechas
    const batchMap = new Map<string, CalendarItem>()
    data.forEach((item) => {
        const key = item.date.substring(0, 10)
        batchMap.set(key, { ...item, date: key })
    })

    const firstDay = new Date(current.year, current.month, 1)
    const totalDays = new Date(current.year, current.month + 1, 0).getDate()
    const startPad = firstDay.getDay()

    function prevMonth() {
        setCurrent((c) => ({
            year: c.month === 0 ? c.year - 1 : c.year,
            month: c.month === 0 ? 11 : c.month - 1,
        }))
    }

    function nextMonth() {
        setCurrent((c) => ({
            year: c.month === 11 ? c.year + 1 : c.year,
            month: c.month === 11 ? 0 : c.month + 1,
        }))
    }

    function getDiffDays(dateStr: string): number {
        const target = new Date(dateStr + 'T00:00:00').getTime()
        const today = new Date(todayStr + 'T00:00:00').getTime()

        return Math.round((target - today) / (1000 * 60 * 60 * 24))
    }

    function getDayClass(dateStr: string, hasData: boolean): string {
        if (!hasData) {
            return 'text-gray-400 hover:bg-gray-50'
        }

        const diff = getDiffDays(dateStr)

        if (diff < 0) {
            return 'bg-red-100 text-red-800 border border-red-300 cursor-pointer hover:bg-red-200'
        }

        if (diff <= 7) {
            return 'bg-red-200 text-red-900 border border-red-400 font-bold cursor-pointer hover:bg-red-300'
        }

        if (diff <= 30) {
            return 'bg-amber-100 text-amber-800 border border-amber-200 cursor-pointer hover:bg-amber-200'
        }

        return 'bg-blue-50 text-blue-700 border border-blue-100 cursor-pointer hover:bg-blue-100'
    }

    function handleDayClick(dateStr: string) {
        router.get('/batches', { expiring_date: dateStr })
    }

    const cells = []

    for (let i = 0; i < startPad; i++) {
        cells.push(<div key={`pad-${i}`} />)
    }

    for (let day = 1; day <= totalDays; day++) {
        const dateStr = `${current.year}-${String(current.month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`
        const item = batchMap.get(dateStr)
        const isToday = dateStr === todayStr
        const dayClass = getDayClass(dateStr, !!item)

        cells.push(
            <TooltipProvider key={dateStr} delayDuration={100}>
                <Tooltip>
                    <TooltipTrigger asChild>
                        <div
                            onClick={() => item && handleDayClick(dateStr)}
                            className={`
                                aspect-square flex flex-col items-center justify-center border
                                rounded-lg text-xs transition-colors select-none cursor-pointer
                                ${isToday ? 'ring-2 ring-blue-500 ring-offset-1' : ''}
                                ${dayClass}
                            `}
                        >
                            <span>{day}</span>
                            {item && (
                                <span className="text-[9px] font-bold leading-none mt-0.5">
                                    {item.count}
                                </span>
                            )}
                        </div>
                    </TooltipTrigger>
                    {item && (
                        <TooltipContent side="top" className="max-w-64 p-3 z-50">
                            <p className="font-semibold text-sm mb-2">
                                {day} {MONTHS[current.month]} — {item.count} lote(s)
                            </p>
                            <div className="space-y-1.5">
                                {item.batches.slice(0, 5).map((b) => (
                                    <div key={b.id} className="text-xs space-y-0.5">
                                        <span className="font-mono font-medium text-white">
                                            {b.batch_number}
                                        </span>
                                        <span className="text-gray-300 mx-1">·</span>
                                        <span className="text-gray-200">{b.product_name}</span>
                                        <span className="text-gray-400 ml-1">
                                            ({b.quantity} uds)
                                        </span>
                                    </div>
                                ))}
                                {item.batches.length > 5 && (
                                    <p className="text-xs text-gray-400 italic">
                                        +{item.batches.length - 5} más...
                                    </p>
                                )}
                            </div>
                        </TooltipContent>
                    )}
                </Tooltip>
            </TooltipProvider>
        )
    }

    return (
        <Card className="flex flex-col">
            <CardHeader className="pb-3">
                <div className="flex items-center justify-between">
                    <CardTitle className="text-sm font-semibold flex items-center gap-2 justify-between">
                        <CalendarX className="h-4 w-4 text-red-500" />
                        Vencimientos — próximos 90 días
                    </CardTitle>
                    <span className="text-xs font-normal text-gray-400">
                        ({batchMap.size} días con datos)
                    </span>
                </div>
            </CardHeader>

            <CardContent className="flex flex-col gap-6">
                <div className="flex items-center w-full justify-between gap-2">
                    <Button variant="ghost" size="sm" className="h-7 w-7  p-0 cursor-pointer" onClick={prevMonth}>
                        <ChevronLeft className="h-4 w-4" />
                    </Button>
                    <span className="text-sm font-medium min-w-32 text-center">
                        {MONTHS[current.month]} {current.year}
                    </span>
                    <Button variant="ghost" size="sm" className="h-7 w-7 p-0 cursor-pointer" onClick={nextMonth}>
                        <ChevronRight className="h-4 w-4" />
                    </Button>
                </div>
                {/* Si no hay datos, mensaje claro */}
                {batchMap.size === 0 && (
                    <div className="text-center py-4 mb-3 bg-gray-50 rounded-lg">
                        <p className="text-sm text-gray-500">
                            No hay lotes con vencimiento en los próximos 90 días
                        </p>
                        <p className="text-xs text-gray-400 mt-1">
                            data.length recibido: {data.length}
                        </p>
                    </div>
                )}

                {/* Cabecera días */}
                <div className="grid grid-cols-7 mb-1">
                    {DAYS.map((d) => (
                        <div key={d} className="text-center text-xs font-medium text-gray-400 py-1">
                            {d}
                        </div>
                    ))}
                </div>

                {/* Grid */}
                <div className="grid grid-cols-7 gap-1">
                    {cells}
                </div>
            </CardContent>
            <CardFooter>
                {/* Leyenda */}
                <div className="flex flex-wrap items-center gap-4 mt-3 pt-3 border-t text-xs text-gray-500">
                    <span className="flex items-center gap-1.5">
                        <span className="w-3 h-3 rounded bg-red-400 border border-red-400 inline-block" />
                        1–7 días
                    </span>
                    <span className="flex items-center gap-1.5">
                        <span className="w-3 h-3 rounded bg-amber-100 border border-amber-200 inline-block" />
                        8–30 días
                    </span>
                    <span className="flex items-center gap-1.5">
                        <span className="w-3 h-3 rounded bg-blue-50 border border-blue-100 inline-block" />
                        31–90 días
                    </span>
                </div>
            </CardFooter>
        </Card>
    )
}