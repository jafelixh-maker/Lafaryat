import { Head, router } from '@inertiajs/react'
import { ArrowLeft } from 'lucide-react'
import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'

// Importaciones de los componentes modulares
import type { SelectOption, PageProps, Product, Batch } from '@/types'
import { DepartureCart } from './components/DepartureCart'
import { DepartureParams } from './components/DepartureParams'
import type { ClientOption } from './components/DepartureParams'
import { ProductSearch } from './components/ProductSearch'

interface Props extends PageProps {
    categories: SelectOption[]
    clients: ClientOption[]
}

export default function DepartureCreate({ categories, clients }: Props) {
    const [form, setForm] = useState<{ client_id: number | null; departure_date: string; notes: string }>({
        client_id: null,
        departure_date: new Date().toISOString().split('T')[0],
        notes: '',
    })

    const [cart, setCart] = useState<any[]>([])
    const [errors, setErrors] = useState<Record<string, string>>({})
    const [processing, setProcessing] = useState(false)

    // Handlers globales que se distribuyen a los componentes hijos
    function handleBatchSelect(product: Product, batch: Batch) {
        const existingIdx = cart.findIndex((c) => c.product_id === product.id && c.batch_id === batch.id)

        if (existingIdx >= 0) {
            setCart(prev => prev.map((item, i) => i === existingIdx ? { ...item, quantity: item.quantity + 1 } : item))

            return
        }

        setCart(prev => [...prev, {
            product_id: product.id,
            product_name: product.name,
            product_sku: product.sku,
            batch_id: batch.id,
            batch_number: batch.batch_number,
            expiration_date: batch.expiration_date,
            available_qty: batch.current_quantity,
            quantity: 1,
            unit_price: parseFloat(product.sale_price) || 0,
        }])
        setErrors({})
    }

    const totalItems = cart.length
    const totalQuantity = cart.reduce((sum, c) => sum + c.quantity, 0)
    const totalAmount = cart.reduce((sum, c) => sum + c.quantity * c.unit_price, 0)

    function handleSubmit() {
        if (cart.length === 0) {
            setErrors({ cart: 'Agrega al menos un producto.' })

            return
        }

        if (!form.client_id) {
            setErrors({ client_id: 'Selecciona el cliente de la salida.' })

            return
        }

        setProcessing(true)
        router.post('/departures', {
            ...form,
            details: cart.map(item => ({
                product_id: item.product_id,
                batch_id: item.batch_id,
                quantity: item.quantity,
                unit_price: item.unit_price,
            }))
        }, {
            onError: (errs) => {
                setErrors(errs); setProcessing(false)
            },
            onFinish: () => setProcessing(false),
        })
    }

    return (
        <>
            <Head title="Nueva salida" />
            <div className="lafaryat-page">

                {/* Header */}
                <div className="lafaryat-page-header">
                    <div className="flex items-center gap-3">
                        <Button variant="ghost" size="icon" className="rounded-xl border border-slate-200 bg-white hover:bg-slate-50" onClick={() => router.get('/departures')}>
                            <ArrowLeft className="h-4 w-4 text-slate-600" />
                        </Button>
                        <div>
                            <h1 className="text-2xl font-bold tracking-tight">Registrar salida</h1>
                            <p className="text-xs font-medium text-slate-500 mt-0.5">Despacho de productos a un cliente registrado</p>
                        </div>
                    </div>
                </div>

                {/* Grid Bifocal Modular */}
                <div className="grid grid-cols-1 lg:grid-cols-12 h-full gap-6 items-start">
                    <div className="lg:col-span-7 flex flex-col gap-6 h-full">
                        <ProductSearch categories={categories} onBatchSelect={handleBatchSelect} />
                        <DepartureCart
                            cart={cart}
                            updateCartQty={(i: number, v: string) => setCart(p => p.map((item, idx) => idx === i ? { ...item, quantity: parseInt(v) || 0 } : item))}
                            updateCartPrice={(i: number, v: string) => setCart(p => p.map((item, idx) => idx === i ? { ...item, unit_price: parseFloat(v) || 0 } : item))}
                            removeFromCart={(i: number) => setCart(p => p.filter((_, idx) => idx !== i))}
                            errors={errors}
                        />
                    </div>

                    <div className="lg:col-span-5 flex flex-col gap-2 lg:sticky lg:top-6 h-full">
                        <DepartureParams form={form} setForm={setForm} errors={errors} clients={clients} />

                        {/* Caja de Totales */}
                        <Card className="border-0 shadow-md bg-gradient-to-br from-[#004f7d] to-[#003a5c] text-white overflow-hidden h-full">
                            <CardContent className="p-6 space-y-4 h-full flex flex-col justify-between">
                                <div className="flex items-center justify-between border-b border-white/15 pb-3">
                                    <div className="space-y-0.5">
                                        <p className="text-[10px] font-bold uppercase tracking-wider text-[#a9dc7a]">Resumen de la salida</p>
                                        <p className="text-xs text-slate-300 font-medium">{totalItems} productos · {totalQuantity} unidades</p>
                                    </div>
                                    <div className="text-right">
                                        <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Total Neto</p>
                                        <p className="text-2xl font-extrabold tracking-tight text-white">S/ {totalAmount.toFixed(2)}</p>
                                    </div>
                                </div>
                                <div className="grid grid-cols-3 gap-2">
                                    <Button variant="ghost" className="col-span-1 text-white/80 border border-white/20 hover:text-white hover:bg-white/10 text-xs font-semibold rounded-xl h-10" onClick={() => router.get('/departures')}>
                                        Cancelar
                                    </Button>
                                    <Button onClick={handleSubmit} disabled={processing || cart.length === 0} className="col-span-2 bg-[#7cc242] hover:bg-[#6aae35] text-[#0b2b17] text-xs font-bold tracking-wide rounded-xl h-10 shadow-md">
                                        {processing ? 'Procesando...' : 'Registrar salida'}
                                    </Button>
                                </div>
                            </CardContent>
                        </Card>
                    </div>
                </div>
            </div>
        </>
    )
}