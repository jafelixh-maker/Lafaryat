"use client"

import { Head, router } from '@inertiajs/react'
import { ArrowLeft } from 'lucide-react'
import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Checkbox } from '@/components/ui/checkbox'
import type { SelectOption, PageProps, Product } from '@/types'
import { EntryCart } from './components/EntryCart'
import { EntryParams } from './components/EntryParams'
import { ProductSearch } from './components/ProductSearchModal'

interface Props extends PageProps {
    laboratories: SelectOption[]
    categories: SelectOption[]
}

interface DetailRow {
    product_id: number
    product_name: string
    product_sku: string | null
    batch_number: string
    expiration_date: string
    quantity: number
    unit_price: number
}

export default function EntryCreate({ laboratories, categories }: Props) {
    const [form, setForm] = useState({
        laboratory_id: '',
        document_type: '',
        invoice_number: '',
        entry_date: new Date().toISOString().split('T')[0],
        notes: '',
    })

    const [details, setDetails] = useState<DetailRow[]>([])
    const [errors, setErrors] = useState<Record<string, string>>({})
    const [processing, setProcessing] = useState(false)
    const [autoConfirm, setAutoConfirm] = useState(false)

    function handleProductSelect(product: Product) {
        const existingIdx = details.findIndex((d) => d.product_id === product.id)

        if (existingIdx >= 0) {
            setDetails((prev) =>
                prev.map((item, i) => i === existingIdx ? { ...item, quantity: item.quantity + 1 } : item)
            )

            return
        }

        setDetails((prev) => [
            ...prev,
            {
                product_id: product.id,
                product_name: product.name,
                product_sku: product.sku,
                batch_number: '',
                expiration_date: '',
                quantity: 1,
                unit_price: parseFloat(product.purchase_price) || 0,
            },
        ])
        setErrors({})
    }

    const totalItems = details.length
    const totalQuantity = details.reduce((sum, d) => sum + d.quantity, 0)
    const totalAmount = details.reduce((sum, d) => sum + d.quantity * d.unit_price, 0)

    function handleSubmit() {
        if (details.length === 0) {
            setErrors({ details: 'Agrega al menos un medicamento.' })

            return
        }

        // Validar campos inline requeridos antes de despachar
        const missingFields = details.some((d) => !d.batch_number.trim() || !d.expiration_date)

        if (missingFields) {
            setErrors({ details: 'Por favor, completa el lote y vencimiento de todos los fármacos.' })

            return
        }

        setProcessing(true)
        router.post('/entries', {
            ...form,
            auto_confirm: autoConfirm,
            details: details.map((d) => ({
                product_id: d.product_id,
                batch_id: null,
                batch_number: d.batch_number,
                expiration_date: d.expiration_date,
                manufacturing_date: null,
                quantity: d.quantity,
                unit_price: d.unit_price,
            })),
        }, {
            onError: (errs) => {
                setErrors(errs)
                setProcessing(false)
            },
            onFinish: () => {
                setProcessing(false)
            },
        })
    }

    return (
        <>
            <Head title="Registrar Ingreso de Lote" />

            <div className="flex flex-col justify-start gap-2 p-8 h-full bg-slate-50/60">
                {/* Header */}
                <div className="flex items-center justify-between pb-4 border-b border-slate-100">
                    <div className="flex items-center gap-3">
                        <Button variant="ghost" size="icon" className="rounded-xl hover:bg-white border border-transparent hover:border-slate-100 shadow-sm" onClick={() => router.get('/entries')}>
                            <ArrowLeft className="h-4 w-4 text-slate-600" />
                        </Button>
                        <div>
                            <h1 className="text-2xl font-bold tracking-tight text-slate-900">Registrar Ingreso</h1>
                            <p className="text-xs font-medium text-slate-400 mt-0.5">Operación de carga y alta masiva de lotes en el almacén</p>
                        </div>
                    </div>
                </div>

                {/* Grid Bifocal Asimétrico Sincronizado */}
                <div className="grid grid-cols-1 lg:grid-cols-12 h-full gap-6 items-start">
                    {/* Bloque Izquierdo: Buscador Estático y Carrito (7/12) */}
                    <div className="lg:col-span-7 flex flex-col gap-6 h-full">
                        <ProductSearch categories={categories} onProductSelect={handleProductSelect} />

                        <EntryCart
                            details={details}
                            updateDetailField={(i, field, val) => setDetails(p => p.map((item, idx) => {
                                if (idx !== i) {
                                    return item
                                }

                                return {
                                    ...item,
                                    [field]: field === 'quantity' ? (parseInt(val) || 0) : field === 'unit_price' ? (parseFloat(val) || 0) : val
                                }
                            }))}
                            removeDetail={(i) => setDetails(p => p.filter((_, idx) => idx !== i))}
                            errors={errors}
                        />
                    </div>

                    {/* Bloque Derecho: Parámetros Operativos y Tarjeta de Totales Oscura (5/12) */}
                    <div className="lg:col-span-5 flex flex-col gap-2 lg:sticky lg:top-6 h-full">
                        <EntryParams form={form} setForm={setForm} laboratories={laboratories} errors={errors} />

                        {/* Caja de Totales Oscura */}
                        <Card className="border-slate-100 shadow-sm bg-slate-900 text-white overflow-hidden h-full">
                            <CardContent className="p-6 space-y-4 h-full flex flex-col justify-between">
                                <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                                    <div className="space-y-0.5">
                                        <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Resumen del Lote</p>
                                        <p className="text-xs text-slate-300 font-medium">{totalItems} productos · {totalQuantity} unidades</p>
                                    </div>
                                    <div className="text-right">
                                        <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Total Inversión</p>
                                        <p className="text-2xl font-extrabold tracking-tight text-white">S/ {totalAmount.toFixed(2)}</p>
                                    </div>
                                </div>

                                <div className="flex items-start gap-2.5 py-1">
                                    <Checkbox
                                        id="auto-confirm"
                                        className="mt-0.5 border-slate-700 rounded focus:ring-primary data-[state=checked]:bg-primary data-[state=checked]:border-primary"
                                        checked={autoConfirm}
                                        onCheckedChange={(val) => setAutoConfirm(val as boolean)}
                                    />
                                    <label htmlFor="auto-confirm" className="text-[11px] font-medium leading-tight text-slate-400 cursor-pointer select-none">
                                        Aprobar e inyectar stock inmediatamente al guardar (evita bandeja de borrador).
                                    </label>
                                </div>

                                <div className="grid grid-cols-3 gap-2 pt-1">
                                    <Button variant="ghost" className="col-span-1 text-slate-400 border border-slate-800 hover:text-white hover:bg-slate-800 text-xs font-semibold rounded-xl h-10" onClick={() => router.get('/entries')}>
                                        Cancelar
                                    </Button>
                                    <Button onClick={handleSubmit} disabled={processing || details.length === 0} className="col-span-2 bg-primary hover:bg-primary/80 text-white text-xs font-bold tracking-wide rounded-xl h-10 shadow-md">
                                        {processing ? 'Procesando...' : 'Confirmar Ingreso'}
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