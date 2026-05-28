"use client"

import { Trash2, ShoppingCart } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'

interface DetailRow {
    product_id: number
    product_name: string
    product_sku: string | null
    batch_number: string
    expiration_date: string
    quantity: number
    unit_price: number
}

interface Props {
    details: DetailRow[]
    updateDetailField: (index: number, field: keyof DetailRow, value: string) => void
    removeDetail: (index: number) => void
    errors: Record<string, string>
}

export function EntryCart({ details, updateDetailField, removeDetail, errors }: Props) {
    return (
        <Card className="border-slate-100 shadow-sm h-full bg-white rounded-xl">
            <CardHeader className="py-3 border-b flex items-center border-slate-50">
                <CardTitle className="text-xs font-bold uppercase tracking-wider text-slate-400">
                    Detalle de Medicamentos Cargados
                </CardTitle>
            </CardHeader>
            <CardContent className="px-4 py-0 h-full">
                {errors.details && (
                    <p className="text-xs font-bold text-rose-600 bg-rose-50 px-4 py-2 rounded-lg my-2 border border-rose-100">
                        {errors.details}
                    </p>
                )}

                {details.length === 0 ? (
                    <div className="flex flex-col h-full items-center justify-center py-20 text-slate-300">
                        <ShoppingCart className="h-10 w-10 mb-2 stroke-1" />
                        <p className="text-xs font-semibold text-slate-400">El borrador está vacío. Selecciona medicamentos arriba.</p>
                    </div>
                ) : (
                    <div className="overflow-x-auto w-full">
                        <Table>
                            <TableHeader>
                                <TableRow className="bg-slate-50/50 text-[11px] font-bold">
                                    <TableHead className="w-10 text-center">Item</TableHead>
                                    <TableHead>Descripción</TableHead>
                                    <TableHead className="w-28">Nº Lote</TableHead>
                                    <TableHead className="w-36">Vencimiento</TableHead>
                                    <TableHead className="text-center w-20">Cant.</TableHead>
                                    <TableHead className="text-right w-24">Costo U.</TableHead>
                                    <TableHead className="text-right w-24">Subtotal</TableHead>
                                    <TableHead className="w-10" />
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {details.map((item, i) => (
                                    <TableRow key={i} className="text-xs border-b border-slate-100/70">
                                        <TableCell className="text-center text-slate-400 font-medium">{i + 1}</TableCell>
                                        <TableCell>
                                            <p className="font-bold text-slate-800">{item.product_name}</p>
                                            {item.product_sku && <p className="text-[10px] font-mono font-medium text-slate-400">{item.product_sku}</p>}
                                        </TableCell>
                                        <TableCell>
                                            <Input
                                                className="h-7 w-24 font-mono font-bold text-xs focus-visible:ring-primary rounded-md"
                                                value={item.batch_number}
                                                placeholder="Lote..."
                                                onChange={(e) => updateDetailField(i, 'batch_number', e.target.value)}
                                            />
                                        </TableCell>
                                        <TableCell>
                                            <Input
                                                type="date"
                                                className="h-7 w-32 font-bold text-xs text-slate-600 focus-visible:ring-primary rounded-md"
                                                value={item.expiration_date}
                                                onChange={(e) => updateDetailField(i, 'expiration_date', e.target.value)}
                                            />
                                        </TableCell>
                                        <TableCell>
                                            <Input
                                                type="number"
                                                className="h-7 w-16 text-center font-bold font-mono rounded-md border-slate-200"
                                                value={item.quantity}
                                                onChange={(e) => updateDetailField(i, 'quantity', e.target.value)}
                                            />
                                        </TableCell>
                                        <TableCell>
                                            <Input
                                                type="number"
                                                step="0.01"
                                                className="h-7 w-20 text-right font-bold font-mono rounded-md border-slate-200 ml-auto"
                                                value={item.unit_price === 0 ? '' : item.unit_price}
                                                onChange={(e) => updateDetailField(i, 'unit_price', e.target.value)}
                                            />
                                        </TableCell>
                                        <TableCell className="text-right font-bold text-slate-800 font-mono">
                                            S/ {(item.quantity * item.unit_price).toFixed(2)}
                                        </TableCell>
                                        <TableCell>
                                            <Button variant="ghost" size="icon" className="h-7 w-7 text-slate-400 hover:text-rose-500 rounded-lg" onClick={() => removeDetail(i)}>
                                                <Trash2 className="h-3.5 w-3.5" />
                                            </Button>
                                        </TableCell>
                                    </TableRow>
                                ))}
                            </TableBody>
                        </Table>
                    </div>
                )}
            </CardContent>
        </Card>
    )
}