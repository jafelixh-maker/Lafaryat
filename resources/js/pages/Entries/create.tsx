"use client"

import { Head, router } from '@inertiajs/react'
import { todayLocal } from '@/lib/date'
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
        entry_date: todayLocal(),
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
                unit_price: 0,
            },
        ])
        setErrors({})
    }

    const totalItems = details.length
    const totalQuantity = details.reduce((sum, d) => sum + d.quantity, 0)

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

            <div className="lafaryat-page">
                {/* Header */}
                <div className="lafaryat-page-header">
                    <div className="flex items-center gap-3">
                        <Button variant="ghost" size="icon" className="rounded-xl hover:bg-white border border-transparent hover:border-slate-100 shadow-sm" onClick={() => router.get('/entries')}>
                            <ArrowLeft className="h-4 w-4 text-slate-600" />
                        </Button>
                        <div>
                            <h1>Registrar ingreso</h1>
                            <p>Entrada de productos y lotes al almacén</p>
                        </div>
                    </div>
                </div>

                {/* Grid Bifocal Asimétrico Sincronizado */}
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
                    {/* Bloque Izquierdo: Buscador Estático y Carrito (7/12) */}
                    <div className="lg:col-span-7 flex flex-col gap-4">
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
                    <div className="lg:col-span-5 flex flex-col gap-3 lg:sticky lg:top-0">
                        <EntryParams form={form} setForm={setForm} laboratories={laboratories} errors={errors} />

                        {/* Caja de Totales Oscura */}
                        <Card className="border-0 shadow-md bg-gradient-to-br from-[#004f7d] to-[#003a5c] text-white overflow-hidden py-0">
                            <CardContent className="p-4 space-y-3">
                                <div className="flex items-center justify-between border-b border-white/15 pb-3">
                                    <div className="space-y-0.5">
                                        <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Resumen del ingreso</p>
                                        <p className="text-xs text-slate-300 font-medium">{totalItems} productos · {totalQuantity} unidades</p>
                                    </div>
                                </div>

                                <div className="flex items-start gap-2.5 py-1">
                                    <Checkbox
                                        id="auto-confirm"
                                        className="mt-0.5 border-slate-700 rounded focus:ring-primary data-[state=checked]:bg-primary data-[state=checked]:border-primary"
                                        checked={autoConfirm}
                                        onCheckedChange={(val) => setAutoConfirm(val as boolean)}
                                    />
                                    <label htmlFor="auto-confirm" className="text-[11px] font-medium leading-tight text-white/75 cursor-pointer select-none">
                                        Confirmar el ingreso al guardar (suma el stock de inmediato).
                                    </label>
                                </div>

                                <div className="grid grid-cols-3 gap-2 pt-1">
                                    <Button variant="ghost" className="col-span-1 text-white/80 border border-white/20 hover:text-white hover:bg-white/10 text-xs font-semibold rounded-xl h-10" onClick={() => router.get('/entries')}>
                                        Cancelar
                                    </Button>
                                    <Button onClick={handleSubmit} disabled={processing || details.length === 0} className="col-span-2 bg-[#7cc242] hover:bg-[#6aae35] text-[#0b2b17] text-xs font-bold tracking-wide rounded-xl h-10 shadow-md">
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