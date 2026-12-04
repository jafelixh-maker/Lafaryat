"use client"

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
        setCurrent((c) => {
            return {
                year: c.month === 0 ? c.year - 1 : c.year,
                month: c.month === 0 ? 11 : c.month - 1,
            }
        })
    }

    function nextMonth() {
        setCurrent((c) => {
            return {
                year: c.month === 11 ? c.year + 1 : c.year,
                month: c.month === 11 ? 0 : c.month + 1,
            }
        })
    }

    function getDiffDays(dateStr: string): number {
        const target = new Date(dateStr + 'T00:00:00').getTime()
        const today = new Date(todayStr + 'T00:00:00').getTime()

        return Math.round((target - today) / (1000 * 60 * 60 * 24))
    }

    function getDayClass(dateStr: string, hasData: boolean): string {
        if (!hasData) {
            return 'border-transparent text-slate-500 dark:text-slate-400'
        }

        const diff = getDiffDays(dateStr)

        if (diff < 0) {
            return 'bg-rose-50 text-rose-700 border-rose-200 cursor-pointer hover:bg-rose-100/80 dark:bg-rose-500/15 dark:text-rose-300 dark:border-rose-500/30'
        }

        if (diff <= 7) {
            return 'bg-rose-100 text-rose-900 border-rose-200 cursor-pointer hover:bg-rose-200/80 dark:bg-rose-500/30 dark:text-rose-100 dark:border-rose-400/40'
        }

        if (diff <= 30) {
            return 'bg-amber-50 text-amber-800 border-amber-200 cursor-pointer hover:bg-amber-100/80 dark:bg-amber-500/20 dark:text-amber-200 dark:border-amber-400/30'
        }

        return 'bg-[#004f7d]/8 text-[#004f7d] border-[#004f7d]/15 cursor-pointer hover:bg-[#004f7d]/15 dark:bg-sky-400/15 dark:text-sky-200 dark:border-sky-400/25'
    }

    function handleDayClick(dateStr: string) {
        router.get('/batches', { expiring_date: dateStr })
    }

    const cells = []

    for (let i = 0; i < startPad; i++) {
        cells.push(<div key={`pad-${i}`} className="aspect-square w-8 h-8" />)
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
                            onClick={() => {
                                if (item) {
                                    handleDayClick(dateStr)
                                }
                            }}
                            className={`
                                aspect-square h-8 w-8 flex flex-col items-center justify-center border
                                rounded-full text-xs font-semibold transition-all duration-150 select-none cursor-default
                                ${isToday ? 'z-10 bg-[#004f7d]! text-white! border-[#004f7d]! dark:bg-[#7cc242]! dark:text-[#0d1822]! dark:border-[#7cc242]!' : ''}
                                ${dayClass}
                            `}
                        >
                            <span>{day}</span>
                        </div>
                    </TooltipTrigger>
                    {item && (
                        <TooltipContent side="top" className="max-w-64 p-3 z-50 bg-slate-950 border-slate-800 rounded-xl text-white shadow-xl">
                            <p className="font-bold text-[11px] mb-2 text-slate-400 border-b border-slate-800 pb-1.5">
                                {day} de {MONTHS[current.month]} — {item.count} lote(s)
                            </p>
                            <div className="space-y-2">
                                {item.batches.slice(0, 5).map((b) => (
                                    <div key={b.id} className="text-[11px] leading-tight flex flex-col gap-0.5">
                                        <p className="font-bold text-slate-200 truncate">{b.product_name}</p>
                                        <div className="flex items-center gap-1 text-[10px]">
                                            <span className="font-mono font-bold text-amber-400 bg-amber-500/10 px-1 rounded">{b.batch_number}</span>
                                            <span className="text-slate-500">({b.quantity} uds)</span>
                                        </div>
                                    </div>
                                ))}
                                {item.batches.length > 5 && (
                                    <p className="text-[10px] text-slate-500 italic pt-0.5 border-t border-slate-900">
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
        <Card className="border-slate-100 shadow-sm bg-white dark:border-[#24384a] dark:bg-[#13222f] h-[360px] flex flex-col justify-between rounded-xl overflow-hidden gap-2 py-2">
            {/* Header del Calendario */}
            <CardHeader className="border-b border-slate-50 flex items-center! p-2! px-6! justify-between">
                <div className="flex items-center justify-between w-full">
                    <CardTitle className="text-sm font-semibold text-[#003a5c] flex items-center gap-2">
                        Monitoreo de Vencimientos
                    </CardTitle>
                    <span className="text-[11px] font-medium text-slate-500 bg-slate-100 px-2.5 py-0.5 rounded-md dark:bg-white/5 dark:text-slate-400">
                        {data.length} alertas activas
                    </span>
                </div>
            </CardHeader>

            {/* Selector de Meses e Interfaz de Grilla */}
            <CardContent className="flex-1 flex flex-col gap-2 justify-start">
                <div className="flex items-center w-full justify-between p-1">
                    <Button variant="ghost" size="icon" className="h-7 w-7 rounded-md text-slate-500 hover:bg-slate-100 dark:hover:bg-white/10" onClick={prevMonth}>
                        <ChevronLeft className="h-4 w-4" />
                    </Button>
                    <span className="text-sm font-semibold text-[#003a5c] dark:text-slate-100">
                        {MONTHS[current.month]} {current.year}
                    </span>
                    <Button variant="ghost" size="icon" className="h-7 w-7 rounded-md text-slate-500 hover:bg-slate-100 dark:hover:bg-white/10" onClick={nextMonth}>
                        <ChevronRight className="h-4 w-4" />
                    </Button>
                </div>

                <div className="flex flex-col gap-2 w-full flex-1 justify-center">
                    {/* Cabecera de Días de la Semana */}
                    <div className="grid grid-cols-7 w-full text-center">
                        {DAYS.map((d) => (
                            <div key={d} className="text-[11px] font-medium text-slate-400 dark:text-slate-500">
                                {d}
                            </div>
                        ))}
                    </div>

                    {/* Grilla de Celdas de Días Sincronizadas */}
                    <div className="grid grid-cols-7 w-full place-items-center gap-y-1 gap-x-0">
                        {cells}
                    </div>
                </div>
            </CardContent>

            {/* Footer con Leyenda Comercial */}
            <CardFooter className="pb-2 pt-2 border-t border-slate-50">
                <div className="flex flex-wrap items-center justify-between text-[10px] gap-2 font-bold text-slate-400 w-full">
                    <span className="flex items-center gap-1.5">
                        <span className="w-2 h-2 rounded bg-rose-500" />
                        Crítico (1-7d)
                    </span>
                    <span className="flex items-center gap-1.5">
                        <span className="w-2 h-2 rounded bg-amber-400" />
                        Alerta (8-30d)
                    </span>
                    <span className="flex items-center gap-1.5">
                        <span className="w-2 h-2 rounded bg-primary" />
                        Estable (31-90d)
                    </span>
                </div>
            </CardFooter>
        </Card>
    )
}