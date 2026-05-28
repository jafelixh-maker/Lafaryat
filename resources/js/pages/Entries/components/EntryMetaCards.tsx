"use client"

import { Layers, ShoppingBag, Landmark } from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'

interface Props {
    totalItems: number
    totalQuantity: number
    totalAmount: number
}

export function EntryMetaCards({ totalItems, totalQuantity, totalAmount }: Props) {
    return (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 w-full">
            <Card className="border-slate-100 py-4 shadow-sm bg-white rounded-xl">
                <CardHeader className="flex flex-row items-center gap-2 space-y-0">
                    <div className="p-1.5 rounded-lg bg-primary/10 text-primary">
                        <Layers className="h-4 w-4" />
                    </div>
                    <CardTitle className="text-xs font-bold uppercase tracking-wider text-slate-400">Variedad de Fármacos</CardTitle>
                </CardHeader>
                <CardContent>
                    <p className="font-bold text-slate-800 text-sm font-mono">{totalItems} <span className="font-sans font-medium text-xs text-slate-400">ítems</span></p>
                </CardContent>
            </Card>

            <Card className="border-slate-100 py-4 shadow-sm bg-white rounded-xl">
                <CardHeader className="flex flex-row items-center gap-2 space-y-0">
                    <div className="p-1.5 rounded-lg bg-primary/10 text-primary">
                        <ShoppingBag className="h-4 w-4" />
                    </div>
                    <CardTitle className="text-xs font-bold uppercase tracking-wider text-slate-400">Volumen Unidades</CardTitle>
                </CardHeader>
                <CardContent>
                    <p className="font-bold text-slate-800 text-sm font-mono">{totalQuantity} <span className="font-sans font-medium text-xs text-slate-400">uds.</span></p>
                </CardContent>
            </Card>

            <Card className="border-slate-100 py-4 shadow-sm bg-white rounded-xl">
                <CardHeader className="flex flex-row items-center gap-2 space-y-0">
                    <div className="p-1.5 rounded-lg bg-emerald-50 text-emerald-600">
                        <Landmark className="h-4 w-4" />
                    </div>
                    <CardTitle className="text-xs font-bold uppercase tracking-wider text-slate-400">Costo Total Guía</CardTitle>
                </CardHeader>
                <CardContent>
                    <p className="font-black text-emerald-600 text-sm font-mono">S/ {totalAmount.toFixed(2)}</p>
                </CardContent>
            </Card>
        </div>
    )
}