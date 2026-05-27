import { router } from '@inertiajs/react'
import { ChevronLeft, ChevronRight, CalendarX } from 'lucide-react'
import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from '@/components/ui/card'
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip'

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
            return 'text-slate-400 bg-transparent hover:bg-slate-50'
        }

        const diff = getDiffDays(dateStr)

        if (diff < 0) {
            return 'bg-rose-50 text-rose-700 border-rose-200 cursor-pointer hover:bg-rose-100'
        }

        if (diff <= 7) {
            return 'bg-rose-100 text-rose-900 border-rose-300 font-bold cursor-pointer hover:bg-rose-200'
        }

        if (diff <= 30) {
            return 'bg-amber-50 text-amber-800 border-amber-200 cursor-pointer hover:bg-amber-100'
        }

        // Integrado a tu color principal #2C4174 de forma muy sutil (blue soft)
        return 'bg-blue-50 text-[#2C4174] border-blue-100/70 cursor-pointer hover:bg-blue-100'
    }

    function handleDayClick(dateStr: string) {
        router.get('/batches', { expiring_date: dateStr })
    }

    const cells = []

    for (let i = 0; i < startPad; i++) {
        cells.push(<div key={`pad-${i}`} className="aspect-square" />)
    }

    for (let day = 1; day <= totalDays; day++) {
        const dateStr = `${current.year}-${String(current.month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`
        const item = batchMap.get(dateStr)
        const isToday = dateStr === todayStr
        const dayClass = getDayClass(dateStr, !!item)

        cells.push(
            <TooltipProvider key={dateStr} delayDuration={100}>
                <Tooltip>
                    <TooltipTrigger asChild className="w-full">
                        <div
                            onClick={() => item && handleDayClick(dateStr)}
                            className={`
                                aspect-square flex flex-col items-center justify-center border border-slate-100/60
                                rounded-full text-xs font-semibold transition-all duration-150 select-none p-0! m-0! h-8 w-8!
                                ${isToday ? 'ring-2 ring-[#2C4174] ring-offset-1 z-10' : ''}
                                ${dayClass}
                            `}
                        >
                            <span>{day}</span>
                            {/* {item && (
                                <span className="text-[9px] font-extrabold leading-none mt-0.5 px-1 py-0.5 bg-white/60 rounded">
                                    {item.count}
                                </span>
                            )} */}
                        </div>
                    </TooltipTrigger>
                    {item && (
                        <TooltipContent side="top" className="max-w-64 p-3 z-50 bg-slate-900 border-slate-800 rounded-xl text-white shadow-xl">
                            <p className="font-bold text-xs mb-2 text-slate-300">
                                {day} de {MONTHS[current.month]} — {item.count} lote(s)
                            </p>
                            <div className="space-y-2">
                                {item.batches.slice(0, 5).map((b) => (
                                    <div key={b.id} className="text-[11px] leading-relaxed border-b border-slate-800/60 pb-1 last:border-0 last:pb-0">
                                        <span className="font-mono font-bold text-amber-400">{b.batch_number}</span>
                                        <span className="text-slate-400 mx-1">·</span>
                                        <span className="text-slate-200 font-medium">{b.product_name}</span>
                                        <span className="text-slate-400 ml-1">({b.quantity} uds)</span>
                                    </div>
                                ))}
                                {item.batches.length > 5 && (
                                    <p className="text-[10px] text-slate-500 italic pt-0.5">
                                        +{item.batches.length - 5} productos más...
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
        <Card className="border-slate-100 shadow-sm bg-white h-[440px] flex flex-col justify-between gap-1">
            <CardHeader className="pb-2">
                <div className="flex items-center justify-between">
                    <CardTitle className="text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center gap-2">
                        <CalendarX className="h-4 w-4 text-rose-500" />
                        Vencimientos (90 Días)
                    </CardTitle>
                    <span className="text-[10px] font-semibold text-slate-400 bg-slate-100 px-2 py-0.5 rounded-full">
                        {batchMap.size} días alerta
                    </span>
                </div>
            </CardHeader>

            <CardContent className="flex flex-col justify-center gap-4 items-center py-2">

                <div className="flex items-center w-full justify-between px-1">
                    <Button variant="ghost" size="sm" className="h-7 w-7 p-0 rounded-lg hover:bg-slate-100 text-slate-500" onClick={prevMonth}>
                        <ChevronLeft className="h-4 w-4" />
                    </Button>
                    <span className="text-xs font-bold text-slate-700 tracking-wide">
                        {MONTHS[current.month].toUpperCase()} {current.year}
                    </span>
                    <Button variant="ghost" size="sm" className="h-7 w-7 p-0 rounded-lg hover:bg-slate-100 text-slate-500" onClick={nextMonth}>
                        <ChevronRight className="h-4 w-4" />
                    </Button>
                </div>

                {batchMap.size === 0 && (
                    <div className="text-center py-4 bg-slate-50 rounded-xl border border-dashed border-slate-100">
                        <p className="text-xs text-slate-400 font-medium">Sin alertas de vencimiento próximas</p>
                    </div>
                )}

                <div className="flex flex-col gap-2 items-center justify-center w-full h-full gap-2">
                    <div className="grid grid-cols-7 w-full">
                        {DAYS.map((d) => (
                            <div key={d} className="text-center text-[10px] m-0! p-0! font-bold text-slate-400">
                                {d}
                            </div>
                        ))}
                    </div>
                    <div className="grid grid-cols-7 w-full place-items-center gap-2">
                        {cells}
                    </div>
                </div>
            </CardContent>

            <CardFooter className="pb-4 pt-2 border-t border-slate-50">
                <div className="flex flex-wrap items-center text-[10px] gap-4 font-semibold text-slate-400">
                    <span className="flex items-center gap-1.5">
                        <span className="w-2 h-2 rounded bg-rose-400" />
                        Crítico (1-7d)
                    </span>
                    <span className="flex items-center gap-1.5">
                        <span className="w-2 h-2 rounded bg-amber-200" />
                        Alerta (8-30d)
                    </span>
                    <span className="flex items-center gap-1.5">
                        <span className="w-2 h-2 rounded bg-blue-100" />
                        Estable (31-90d)
                    </span>
                </div>
            </CardFooter>
        </Card>
    )
}