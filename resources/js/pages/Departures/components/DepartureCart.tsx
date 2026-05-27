"use client"

import { Trash2, ShoppingCart } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'

interface CartItem {
    product_id: number
    product_name: string
    product_sku: string | null
    batch_id: number
    batch_number: string
    expiration_date: string
    available_qty: number
    quantity: number
    unit_price: number
}

interface Props {
    cart: CartItem[]
    updateCartQty: (index: number, value: string) => void
    updateCartPrice: (index: number, value: string) => void
    removeFromCart: (index: number) => void
    errors: Record<string, string>
}

export function DepartureCart({ cart, updateCartQty, updateCartPrice, removeFromCart, errors }: Props) {
    return (
        <Card className="border-slate-100 shadow-sm h-full bg-white">
            <CardHeader className="py-0! border-b flex items-center border-slate-50">
                <CardTitle className="text-xs font-bold uppercase tracking-wider text-slate-400">Detalle de Medicamentos Cargados</CardTitle>
            </CardHeader>
            <CardContent className="px-4 py-0! h-full">
                {errors.cart && <p className="text-xs font-bold text-rose-600 bg-rose-50 px-4 py-2.5 border-b border-rose-100">{errors.cart}</p>}

                {cart.length === 0 ? (
                    <div className="flex flex-col h-full items-center justify-center py-16 text-slate-300">
                        <ShoppingCart className="h-10 w-10 mb-2 stroke-1" />
                        <p className="text-xs font-semibold text-slate-400">El carrito está vacío. Carga lotes en la parte superior.</p>
                    </div>
                ) : (
                    <Table>
                        <TableHeader>
                            <TableRow className="bg-slate-50/50 hover:bg-slate-50/50 text-[11px] font-bold">
                                <TableHead className="w-10 text-center">Item</TableHead>
                                <TableHead>Descripción</TableHead>
                                <TableHead>Lote</TableHead>
                                <TableHead className="text-center w-28">Cant.</TableHead>
                                <TableHead className="text-right w-28">P. Unitario</TableHead>
                                <TableHead className="text-right w-24">Subtotal</TableHead>
                                <TableHead className="w-10" />
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {cart.map((item, i) => {
                                const overStock = item.quantity > item.available_qty

                                return (
                                    <TableRow key={i} className={`text-xs border-b border-slate-100/70 ${overStock ? 'bg-rose-50/40' : ''}`}>
                                        <TableCell className="text-center text-slate-400 font-medium">{i + 1}</TableCell>
                                        <TableCell>
                                            <p className="font-bold text-slate-800">{item.product_name}</p>
                                            {item.product_sku && <p className="text-[10px] font-mono font-medium text-slate-400">{item.product_sku}</p>}
                                        </TableCell>
                                        <TableCell><span className="font-mono font-bold text-slate-600">{item.batch_number}</span></TableCell>
                                        <TableCell>
                                            <div className="flex flex-col items-center gap-1">
                                                <Input
                                                    type="number"
                                                    className="h-7 w-16 text-center text-xs font-bold rounded-lg border-slate-200"
                                                    value={item.quantity}
                                                    onChange={(e) => updateCartQty(i, e.target.value)}
                                                />
                                                <span className="text-[10px] text-slate-400">máx: {item.available_qty}</span>
                                            </div>
                                        </TableCell>
                                        <TableCell>
                                            <Input
                                                type="number"
                                                step="0.01"
                                                className="h-7 w-20 text-right text-xs font-bold rounded-lg border-slate-200 ml-auto"
                                                value={item.unit_price === 0 ? '' : item.unit_price}
                                                onChange={(e) => updateCartPrice(i, e.target.value)}
                                            />
                                        </TableCell>
                                        <TableCell className="text-right font-bold text-slate-800">
                                            S/ {(item.quantity * item.unit_price).toFixed(2)}
                                        </TableCell>
                                        <TableCell>
                                            <Button variant="ghost" size="icon" className="h-7 w-7 text-slate-400 hover:text-rose-500 rounded-lg" onClick={() => removeFromCart(i)}>
                                                <Trash2 className="h-3.5 w-3.5" />
                                            </Button>
                                        </TableCell>
                                    </TableRow>
                                )
                            })}
                        </TableBody>
                    </Table>
                )}
            </CardContent>
        </Card>
    )
}