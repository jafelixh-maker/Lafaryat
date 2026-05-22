import { Head, router } from '@inertiajs/react'
import { Search, Plus, Trash2, ArrowLeft, PackagePlus } from 'lucide-react'
import { useState, useRef } from 'react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
    Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@/components/ui/select'
import {
    Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from '@/components/ui/table'
import { Textarea } from '@/components/ui/textarea'
import type { SelectOption, PageProps, Product } from '@/types'

interface Props extends PageProps {
    laboratories: SelectOption[]
}

interface DetailRow {
    product_id: number
    product_name: string
    product_sku: string | null
    batch_number: string
    expiration_date: string
    manufacturing_date: string
    quantity: number
    unit_price: number
}

const DOC_TYPES = [
    { value: 'factura', label: 'Factura' },
    { value: 'guia_remision', label: 'Guía de Remisión' },
    { value: 'boleta', label: 'Boleta' },
    { value: 'nota_credito', label: 'Nota de Crédito' },
    { value: 'otro', label: 'Otro' },
]

export default function EntryCreate({ laboratories }: Props) {
    // ── Cabecera ──────────────────────────────────────────────────
    const [form, setForm] = useState({
        laboratory_id: '',
        document_type: '',
        invoice_number: '',
        entry_date: new Date().toISOString().split('T')[0],
        notes: '',
    })

    // ── Buscador inline ───────────────────────────────────────────
    const [query, setQuery] = useState('')
    const [searchResults, setSearchResults] = useState<Product[]>([])
    const [searching, setSearching] = useState(false)
    const [selectedProduct, setSelectedProduct] = useState<Product | null>(null)
    const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null)

    // ── Campos del medicamento a agregar ──────────────────────────
    const [addForm, setAddForm] = useState({
        batch_number: '',
        expiration_date: '',
        manufacturing_date: '',
        quantity: 1,
        unit_price: 0,
    })

    // ── Detalle acumulado ─────────────────────────────────────────
    const [details, setDetails] = useState<DetailRow[]>([])
    const [errors, setErrors] = useState<Record<string, string>>({})
    const [processing, setProcessing] = useState(false)

    // ── Búsqueda con debounce ─────────────────────────────────────
    function handleQueryChange(value: string) {
        setQuery(value)
        setSelectedProduct(null)

        if (value.trim().length < 2) {
            setSearchResults([])

            return
        }

        if (debounceRef.current) {
            clearTimeout(debounceRef.current)
        }

        debounceRef.current = setTimeout(async () => {
            setSearching(true)

            try {
                const res = await fetch(`/products/search?q=${encodeURIComponent(value)}`)
                const data = await res.json()
                setSearchResults(data)
            } catch {
                setSearchResults([])
            } finally {
                setSearching(false)
            }
        }, 300)
    }

    function handleSelectProduct(product: Product) {
        setSelectedProduct(product)
        setQuery(product.name)
        setSearchResults([])
        setAddForm({
            batch_number: '',
            expiration_date: '',
            manufacturing_date: '',
            quantity: 1,
            unit_price: parseFloat(product.purchase_price),
        })
    }

    function handleAddDetail() {
        if (!selectedProduct) {
            setErrors({ product: 'Selecciona un producto de la lista.' })

            return
        }

        if (!addForm.batch_number.trim()) {
            setErrors({ batch_number: 'El número de lote es obligatorio.' })

            return
        }

        if (!addForm.expiration_date) {
            setErrors({ expiration_date: 'La fecha de vencimiento es obligatoria.' })

            return
        }

        if (addForm.quantity < 1) {
            setErrors({ quantity: 'La cantidad debe ser al menos 1.' })

            return
        }

        setDetails((prev) => [...prev, {
            product_id: selectedProduct.id,
            product_name: selectedProduct.name,
            product_sku: selectedProduct.sku,
            batch_number: addForm.batch_number,
            expiration_date: addForm.expiration_date,
            manufacturing_date: addForm.manufacturing_date,
            quantity: addForm.quantity,
            unit_price: addForm.unit_price,
        }])

        // Reset del buscador y campos
        setQuery('')
        setSelectedProduct(null)
        setAddForm({
            batch_number: '', expiration_date: '',
            manufacturing_date: '', quantity: 1, unit_price: 0,
        })
        setErrors({})
    }

    function removeDetail(index: number) {
        setDetails((prev) => prev.filter((_, i) => i !== index))
    }

    function updateDetailQty(index: number, qty: number) {
        setDetails((prev) =>
            prev.map((d, i) => i === index ? { ...d, quantity: qty } : d)
        )
    }

    const totalItems = details.length
    const totalQuantity = details.reduce((sum, d) => sum + d.quantity, 0)
    const totalAmount = details.reduce((sum, d) => sum + d.quantity * d.unit_price, 0)

    function handleSubmit() {
        setErrors({})

        if (!form.laboratory_id) {
            setErrors({ laboratory_id: 'Selecciona un laboratorio.' })

            return
        }

        if (details.length === 0) {
            setErrors({ details: 'Agrega al menos un medicamento.' })

            return
        }

        setProcessing(true)
        router.post('/entries', {
            ...form,
            details: details.map((d) => ({
                product_id: d.product_id,
                batch_id: null,
                batch_number: d.batch_number,
                expiration_date: d.expiration_date,
                manufacturing_date: d.manufacturing_date || null,
                quantity: d.quantity,
                unit_price: d.unit_price,
            })),
        }, {
            onError: (errs) => {
                setErrors(errs); setProcessing(false)
            },
            onFinish: () => setProcessing(false),
        })
    }

    return (
        <>
            <Head title="Nuevo ingreso" />

            <div className="flex flex-col gap-0 p-6">

                {/* ── Título ──────────────────────────────────────── */}
                <div className="flex items-center gap-3 mb-6">
                    <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => router.get('/entries')}
                    >
                        <ArrowLeft className="h-4 w-4" />
                    </Button>
                    <div>
                        <h1 className="text-xl font-bold text-gray-900">
                            Entrada de Medicamentos al Almacén
                        </h1>
                    </div>
                </div>

                <div className="border rounded-lg overflow-hidden bg-white shadow-sm">

                    {/* ── Sección 1: Datos del ingreso ─────────────── */}
                    <div className="p-4 border-b bg-gray-50">
                        <div className="grid grid-cols-3 gap-4">
                            <div className="space-y-1.5">
                                <Label>Fecha de ingreso</Label>
                                <Input
                                    type="date"
                                    value={form.entry_date}
                                    onChange={(e) => setForm({ ...form, entry_date: e.target.value })}
                                />
                            </div>

                            <div className="space-y-1.5">
                                <Label>
                                    Laboratorio / Proveedor <span className="text-red-500">*</span>
                                </Label>
                                <Select
                                    value={form.laboratory_id}
                                    onValueChange={(v) => setForm({ ...form, laboratory_id: v })}
                                >
                                    <SelectTrigger>
                                        <SelectValue placeholder="Seleccionar..." />
                                    </SelectTrigger>
                                    <SelectContent>
                                        {laboratories.map((l) => (
                                            <SelectItem key={l.id} value={l.id.toString()}>
                                                {l.name}
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                                {errors.laboratory_id && (
                                    <p className="text-xs text-red-600">{errors.laboratory_id}</p>
                                )}
                            </div>

                            <div className="space-y-1.5">
                                <Label>Tipo de documento</Label>
                                <Select
                                    value={form.document_type}
                                    onValueChange={(v) => setForm({ ...form, document_type: v })}
                                >
                                    <SelectTrigger>
                                        <SelectValue placeholder="Seleccionar..." />
                                    </SelectTrigger>
                                    <SelectContent>
                                        {DOC_TYPES.map((d) => (
                                            <SelectItem key={d.value} value={d.value}>
                                                {d.label}
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            </div>

                            <div className="space-y-1.5">
                                <Label>Nº de documento</Label>
                                <Input
                                    value={form.invoice_number}
                                    onChange={(e) => setForm({ ...form, invoice_number: e.target.value })}
                                    placeholder="F001-00001234"
                                />
                            </div>

                            <div className="col-span-2 space-y-1.5">
                                <Label>Observación</Label>
                                <Textarea
                                    value={form.notes}
                                    onChange={(e) => setForm({ ...form, notes: e.target.value })}
                                    placeholder="Opcional..."
                                    rows={1}
                                    className="resize-none"
                                />
                            </div>
                        </div>
                    </div>

                    {/* ── Sección 2: Agregar medicamento ───────────── */}
                    <div className="p-4 border-b">
                        <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-3">
                            Agregar Medicamento
                        </p>

                        {/* Buscador */}
                        <div className="flex gap-3 mb-3">
                            <div className="relative flex-1">
                                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                                <Input
                                    className="pl-9"
                                    placeholder="Código o nombre del medicamento..."
                                    value={query}
                                    onChange={(e) => handleQueryChange(e.target.value)}
                                />
                                {/* Dropdown de resultados */}
                                {searchResults.length > 0 && (
                                    <div className="absolute z-50 top-full left-0 right-0 mt-1 bg-white border rounded-lg shadow-lg max-h-48 overflow-y-auto">
                                        {searchResults.map((p) => (
                                            <button
                                                key={p.id}
                                                type="button"
                                                onClick={() => handleSelectProduct(p)}
                                                className="w-full flex items-center justify-between px-3 py-2 hover:bg-gray-50 text-left text-sm"
                                            >
                                                <div>
                                                    <span className="font-medium text-gray-900">{p.name}</span>
                                                    {p.sku && (
                                                        <span className="text-gray-400 ml-2 text-xs">{p.sku}</span>
                                                    )}
                                                </div>
                                                <Badge variant="secondary" className="text-xs ml-2 shrink-0">
                                                    Stock: {p.current_stock}
                                                </Badge>
                                            </button>
                                        ))}
                                    </div>
                                )}
                                {searching && (
                                    <div className="absolute z-50 top-full left-0 right-0 mt-1 bg-white border rounded-lg shadow-lg px-3 py-2 text-sm text-gray-400">
                                        Buscando...
                                    </div>
                                )}
                            </div>
                        </div>

                        {errors.product && (
                            <p className="text-xs text-red-600 mb-2">{errors.product}</p>
                        )}

                        {/* Campos del lote — solo si hay producto seleccionado */}
                        {selectedProduct && (
                            <div className="bg-blue-50 border border-blue-100 rounded-lg p-3 space-y-3">
                                <div className="flex items-center gap-2">
                                    <PackagePlus className="h-4 w-4 text-blue-600" />
                                    <span className="text-sm font-medium text-blue-800">
                                        {selectedProduct.name}
                                    </span>
                                    {selectedProduct.sku && (
                                        <span className="text-xs text-blue-500">
                                            SKU: {selectedProduct.sku}
                                        </span>
                                    )}
                                </div>

                                <div className="grid grid-cols-5 gap-3">
                                    <div className="space-y-1">
                                        <Label className="text-xs">
                                            Nº Lote <span className="text-red-500">*</span>
                                        </Label>
                                        <Input
                                            className="h-8 text-sm"
                                            value={addForm.batch_number}
                                            onChange={(e) => setAddForm({ ...addForm, batch_number: e.target.value })}
                                            placeholder="LT-001"
                                            autoFocus
                                        />
                                        {errors.batch_number && (
                                            <p className="text-xs text-red-600">{errors.batch_number}</p>
                                        )}
                                    </div>

                                    <div className="space-y-1">
                                        <Label className="text-xs">
                                            F. Vencimiento <span className="text-red-500">*</span>
                                        </Label>
                                        <Input
                                            type="date"
                                            className="h-8 text-sm"
                                            value={addForm.expiration_date}
                                            onChange={(e) => setAddForm({ ...addForm, expiration_date: e.target.value })}
                                        />
                                        {errors.expiration_date && (
                                            <p className="text-xs text-red-600">{errors.expiration_date}</p>
                                        )}
                                    </div>

                                    <div className="space-y-1">
                                        <Label className="text-xs">F. Fabricación</Label>
                                        <Input
                                            type="date"
                                            className="h-8 text-sm"
                                            value={addForm.manufacturing_date}
                                            onChange={(e) => setAddForm({ ...addForm, manufacturing_date: e.target.value })}
                                        />
                                    </div>

                                    <div className="space-y-1">
                                        <Label className="text-xs">
                                            Cantidad <span className="text-red-500">*</span>
                                        </Label>
                                        <Input
                                            type="number"
                                            min="1"
                                            className="h-8 text-sm"
                                            value={addForm.quantity}
                                            onChange={(e) => setAddForm({ ...addForm, quantity: parseInt(e.target.value) || 1 })}
                                        />
                                        {errors.quantity && (
                                            <p className="text-xs text-red-600">{errors.quantity}</p>
                                        )}
                                    </div>

                                    <div className="space-y-1">
                                        <Label className="text-xs">P. Compra (S/)</Label>
                                        <Input
                                            type="number"
                                            step="0.01"
                                            min="0"
                                            className="h-8 text-sm"
                                            value={addForm.unit_price}
                                            onChange={(e) => setAddForm({ ...addForm, unit_price: parseFloat(e.target.value) || 0 })}
                                        />
                                    </div>
                                </div>

                                <div className="flex justify-end">
                                    <Button
                                        type="button"
                                        size="sm"
                                        onClick={handleAddDetail}
                                        className="gap-1.5"
                                    >
                                        <Plus className="h-4 w-4" />
                                        Agregar Medicamento
                                    </Button>
                                </div>
                            </div>
                        )}
                    </div>

                    {/* ── Sección 3: Detalle ───────────────────────── */}
                    <div className="p-4">
                        <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-3">
                            Detalle de Medicamentos Ingresados
                        </p>

                        {errors.details && (
                            <p className="text-sm text-red-600 mb-2">{errors.details}</p>
                        )}

                        {details.length === 0 ? (
                            <div className="flex flex-col items-center justify-center py-10 border-2 border-dashed rounded-lg text-gray-300">
                                <PackagePlus className="h-10 w-10 mb-2" />
                                <p className="text-sm">Busca y agrega medicamentos arriba</p>
                            </div>
                        ) : (
                            <>
                                <Table>
                                    <TableHeader>
                                        <TableRow className="bg-gray-50 text-xs">
                                            <TableHead className="w-8">Nº</TableHead>
                                            <TableHead>Medicamento</TableHead>
                                            <TableHead>Lote</TableHead>
                                            <TableHead>F. Vencimiento</TableHead>
                                            <TableHead className="text-center">Cantidad</TableHead>
                                            <TableHead className="text-right">P. Unitario</TableHead>
                                            <TableHead className="text-right">Subtotal</TableHead>
                                            <TableHead className="w-10" />
                                        </TableRow>
                                    </TableHeader>
                                    <TableBody>
                                        {details.map((row, i) => (
                                            <TableRow key={i} className="text-sm">
                                                <TableCell className="text-gray-400 text-xs">
                                                    {i + 1}
                                                </TableCell>
                                                <TableCell>
                                                    <p className="font-medium text-gray-900">
                                                        {row.product_name}
                                                    </p>
                                                    {row.product_sku && (
                                                        <p className="text-xs text-gray-400">
                                                            {row.product_sku}
                                                        </p>
                                                    )}
                                                </TableCell>
                                                <TableCell className="font-mono text-sm">
                                                    {row.batch_number}
                                                </TableCell>
                                                <TableCell className="text-gray-700">
                                                    {new Date(row.expiration_date).toLocaleDateString('es-PE')}
                                                </TableCell>
                                                <TableCell className="text-center">
                                                    <Input
                                                        type="number"
                                                        min="1"
                                                        className="h-7 w-16 text-center text-sm mx-auto"
                                                        value={row.quantity}
                                                        onChange={(e) => updateDetailQty(i, parseInt(e.target.value) || 1)}
                                                    />
                                                </TableCell>
                                                <TableCell className="text-right text-gray-700">
                                                    S/ {row.unit_price.toFixed(2)}
                                                </TableCell>
                                                <TableCell className="text-right font-medium">
                                                    S/ {(row.quantity * row.unit_price).toFixed(2)}
                                                </TableCell>
                                                <TableCell>
                                                    <Button
                                                        type="button"
                                                        variant="ghost"
                                                        size="sm"
                                                        className="h-7 w-7 p-0 text-red-400 hover:text-red-600"
                                                        onClick={() => removeDetail(i)}
                                                    >
                                                        <Trash2 className="h-4 w-4" />
                                                    </Button>
                                                </TableCell>
                                            </TableRow>
                                        ))}
                                    </TableBody>
                                </Table>

                                {/* Totales */}
                                <div className="flex items-center justify-between mt-3 pt-3 border-t">
                                    <div className="flex items-center gap-4 text-sm text-gray-500">
                                        <span>
                                            Total ítems: <span className="font-semibold text-gray-900">{totalItems}</span>
                                        </span>
                                        <span>
                                            Total cantidad: <span className="font-semibold text-gray-900">{totalQuantity}</span>
                                        </span>
                                    </div>
                                    <div className="text-right">
                                        <p className="text-xs text-gray-500">Total del ingreso</p>
                                        <p className="text-xl font-bold text-gray-900">
                                            S/ {totalAmount.toFixed(2)}
                                        </p>
                                    </div>
                                </div>
                            </>
                        )}
                    </div>

                    {/* ── Footer ──────────────────────────────────────── */}
                    <div className="flex items-center justify-between p-4 border-t bg-gray-50">
                        <Button
                            variant="outline"
                            onClick={() => router.get('/entries')}
                        >
                            Cancelar
                        </Button>
                        <Button
                            onClick={handleSubmit}
                            disabled={processing || details.length === 0}
                            className="min-w-32"
                        >
                            {processing ? 'Guardando...' : 'Guardar Ingreso'}
                        </Button>
                    </div>
                </div>
            </div>
        </>
    )
}