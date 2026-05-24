import { Head, router } from '@inertiajs/react'
import { Search, Plus, Trash2, ArrowLeft, PackagePlus } from 'lucide-react'
import { useState, useRef } from 'react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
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

const DOC_TYPES = [
    { value: 'factura', label: 'Factura' },
    { value: 'guia_remision', label: 'Guía de Remisión' },
    { value: 'boleta', label: 'Boleta' },
    { value: 'nota_credito', label: 'Nota de Crédito' },
    { value: 'otro', label: 'Otro' },
]

export default function EntryCreate({ laboratories, categories }: Props) {
    // ── Cabecera ───────────────────────────────────────────────────────────
    const [form, setForm] = useState({
        laboratory_id: '',
        document_type: '',
        invoice_number: '',
        entry_date: new Date().toISOString().split('T')[0],
        notes: '',
    })

    // ── Buscador ───────────────────────────────────────────────────────────
    const [query, setQuery] = useState('')
    const [searchResults, setSearchResults] = useState<Product[]>([])
    const [searching, setSearching] = useState(false)
    const [selectedProduct, setSelectedProduct] = useState<Product | null>(null)
    const [activeCategoryId, setActiveCategoryId] = useState<number | null>(null)
    const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null)

    // ── Campos del medicamento a agregar ───────────────────────────────────
    const [addForm, setAddForm] = useState({
        batch_number: '',
        expiration_date: '',
        quantity: 1,
        unit_price: 0,
    })

    // ── Detalle acumulado ──────────────────────────────────────────────────
    const [details, setDetails] = useState<DetailRow[]>([])
    const [errors, setErrors] = useState<Record<string, string>>({})
    const [processing, setProcessing] = useState(false)

    //Checkbox de confirmar ingreso al guardar
    const [autoConfirm, setAutoConfirm] = useState(false)
    // ── Búsqueda ───────────────────────────────────────────────────────────
    function doSearch(value: string, categoryId: number | null) {
        if (debounceRef.current) {
            clearTimeout(debounceRef.current)
        }

        if (value.trim().length < 2 && categoryId === null) {
            setSearchResults([])

            return
        }

        debounceRef.current = setTimeout(async () => {
            setSearching(true)

            try {
                const params = new URLSearchParams()

                if (value.trim().length >= 2) {
                    params.set('q', value)
                }

                if (categoryId !== null) {
                    params.set('category_id', categoryId.toString())
                }

                const res = await fetch(`/products/search?${params.toString()}`)
                const data = await res.json()
                setSearchResults(data)
            } catch {
                setSearchResults([])
            } finally {
                setSearching(false)
            }
        }, 300)
    }

    function handleQueryChange(value: string) {
        setQuery(value)
        setSelectedProduct(null)

        if (value.trim().length < 2 && activeCategoryId === null) {
            setSearchResults([])

            return
        }

        doSearch(value, activeCategoryId)
    }

    function handleCategoryFilter(categoryId: number | null) {
        setActiveCategoryId(categoryId)
        doSearch(query, categoryId)
    }

    function handleSelectProduct(product: Product) {
        setSelectedProduct(product)
        setQuery(product.name)
        setSearchResults([])
        setAddForm({
            batch_number: '',
            expiration_date: '',
            quantity: 1,
            unit_price: parseFloat(product.purchase_price) || 0,
        })
        setErrors({})
    }

    // ── Agregar al detalle ─────────────────────────────────────────────────
    function handleAddDetail() {
        const newErrors: Record<string, string> = {}

        if (!selectedProduct) {
            newErrors.product = 'Selecciona un producto de la lista.'
        }

        if (!addForm.batch_number.trim()) {
            newErrors.batch_number = 'El número de lote es obligatorio.'
        }

        if (!addForm.expiration_date) {
            newErrors.expiration_date = 'La fecha de vencimiento es obligatoria.'
        }

        if (!addForm.quantity || addForm.quantity < 1) {
            newErrors.quantity = 'La cantidad debe ser al menos 1.'
        }

        if (Object.keys(newErrors).length > 0) {
            setErrors(newErrors)

            return
        }

        setDetails((prev) => [
            ...prev,
            {
                product_id: selectedProduct!.id,
                product_name: selectedProduct!.name,
                product_sku: selectedProduct!.sku,
                batch_number: addForm.batch_number.trim(),
                expiration_date: addForm.expiration_date,
                quantity: addForm.quantity,
                unit_price: addForm.unit_price,
            },
        ])

        // Reset buscador y campos
        setQuery('')
        setSelectedProduct(null)
        setAddForm({ batch_number: '', expiration_date: '', quantity: 1, unit_price: 0 })
        setErrors({})
    }

    function removeDetail(index: number) {
        setDetails((prev) => prev.filter((_, i) => i !== index))
    }

    function updateDetailQty(index: number, value: string) {
        const qty = parseInt(value)

        if (isNaN(qty) || qty < 1) {
            return
        }

        setDetails((prev) =>
            prev.map((d, i) => i === index ? { ...d, quantity: qty } : d)
        )
    }

    // ── Totales ────────────────────────────────────────────────────────────
    const totalItems = details.length
    const totalQuantity = details.reduce((sum, d) => sum + d.quantity, 0)
    const totalAmount = details.reduce((sum, d) => sum + d.quantity * d.unit_price, 0)

    // ── Submit ─────────────────────────────────────────────────────────────
    function handleSubmit() {
        const newErrors: Record<string, string> = {}

        if (!form.laboratory_id) {
            newErrors.laboratory_id = 'Selecciona un laboratorio.'
        }

        if (details.length === 0) {
            newErrors.details = 'Agrega al menos un medicamento.'
        }

        if (Object.keys(newErrors).length > 0) {
            setErrors(newErrors)

            return
        }

        setProcessing(true)
        router.post('/entries', {
            laboratory_id: form.laboratory_id,
            invoice_number: form.invoice_number || null,
            entry_date: form.entry_date,
            notes: form.notes || null,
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
                setErrors(errs); setProcessing(false)
            },
            onFinish: () => setProcessing(false),
        })
    }

    return (
        <>
            <Head title="Nuevo ingreso" />

            <div className="flex flex-col gap-0 p-6">

                {/* Título */}
                <div className="flex items-center gap-3 mb-6">
                    <Button variant="ghost" size="sm" onClick={() => router.get('/entries')}>
                        <ArrowLeft className="h-4 w-4" />
                    </Button>
                    <h1 className="text-xl font-bold text-gray-900">
                        Entrada de Medicamentos al Almacén
                    </h1>
                </div>

                <div className="border rounded-lg overflow-visible bg-white shadow-sm">

                    {/* ── Sección 1: Datos del ingreso ──────────────────── */}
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
                                    Laboratorio / Proveedor{' '}
                                    <span className="text-red-500">*</span>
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

                    {/* ── Sección 2: Agregar medicamento ────────────────── */}
                    <div className="p-4 border-b">
                        <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-3">
                            Agregar Medicamento
                        </p>

                        {/* Buscador */}
                        <div className="relative mb-2">
                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                            <Input
                                className="pl-9"
                                placeholder="Código o nombre del medicamento..."
                                value={query}
                                onChange={(e) => handleQueryChange(e.target.value)}
                            />

                            {/* Dropdown resultados */}
                            {(searchResults.length > 0 || searching) && (
                                <div className="absolute z-50 top-full left-0 right-0 mt-1 bg-white border rounded-lg shadow-lg max-h-52 overflow-y-auto">
                                    {searching && (
                                        <p className="px-3 py-2 text-sm text-gray-400">Buscando...</p>
                                    )}
                                    {!searching && searchResults.map((p) => (
                                        <button
                                            key={p.id}
                                            type="button"
                                            onClick={() => handleSelectProduct(p)}
                                            className="w-full flex items-center justify-between px-3 py-2 hover:bg-gray-50 text-left text-sm border-b last:border-0"
                                        >
                                            <div>
                                                <span className="font-medium text-gray-900">
                                                    {p.name}
                                                </span>
                                                {p.sku && (
                                                    <span className="text-gray-400 ml-2 text-xs">
                                                        {p.sku}
                                                    </span>
                                                )}
                                            </div>
                                            <Badge variant="secondary" className="text-xs ml-2 shrink-0">
                                                Stock: {p.current_stock}
                                            </Badge>
                                        </button>
                                    ))}
                                </div>
                            )}
                        </div>

                        {/* Badges de categorías */}
                        <div className="flex flex-wrap gap-1.5 mb-3">
                            <button
                                type="button"
                                onClick={() => handleCategoryFilter(null)}
                                className={`px-2.5 py-1 rounded-full text-xs font-medium transition-colors ${activeCategoryId === null
                                    ? 'bg-gray-900 text-white'
                                    : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                                    }`}
                            >
                                Todos
                            </button>
                            {categories.map((c) => (
                                <button
                                    key={c.id}
                                    type="button"
                                    onClick={() => handleCategoryFilter(
                                        activeCategoryId === c.id ? null : c.id
                                    )}
                                    className={`px-2.5 py-1 rounded-full text-xs font-medium transition-colors ${activeCategoryId === c.id
                                        ? 'bg-blue-600 text-white'
                                        : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                                        }`}
                                >
                                    {c.name}
                                </button>
                            ))}
                        </div>

                        {errors.product && (
                            <p className="text-xs text-red-600 mb-2">{errors.product}</p>
                        )}

                        {/* Panel de lote — solo si hay producto seleccionado */}
                        {selectedProduct && (
                            <div className="bg-blue-50 border border-blue-100 rounded-lg p-3 space-y-3">
                                <div className="flex items-center gap-2">
                                    <PackagePlus className="h-4 w-4 text-blue-600 shrink-0" />
                                    <span className="text-sm font-medium text-blue-800">
                                        {selectedProduct.name}
                                    </span>
                                    {selectedProduct.sku && (
                                        <span className="text-xs text-blue-400">
                                            SKU: {selectedProduct.sku}
                                        </span>
                                    )}
                                </div>

                                <div className="grid grid-cols-4 gap-3">
                                    <div className="space-y-1">
                                        <Label className="text-xs">
                                            Nº Lote <span className="text-red-500">*</span>
                                        </Label>
                                        <Input
                                            className="h-8 text-sm"
                                            value={addForm.batch_number}
                                            onChange={(e) =>
                                                setAddForm({ ...addForm, batch_number: e.target.value })
                                            }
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
                                            onChange={(e) =>
                                                setAddForm({ ...addForm, expiration_date: e.target.value })
                                            }
                                        />
                                        {errors.expiration_date && (
                                            <p className="text-xs text-red-600">{errors.expiration_date}</p>
                                        )}
                                    </div>

                                    <div className="space-y-1">
                                        <Label className="text-xs">
                                            Cantidad <span className="text-red-500">*</span>
                                        </Label>
                                        <Input
                                            type="number"
                                            min="1"
                                            className="h-8 text-sm"
                                            value={addForm.quantity === 0 ? '' : addForm.quantity}
                                            onChange={(e) => {
                                                const val = parseInt(e.target.value)
                                                setAddForm({
                                                    ...addForm,
                                                    quantity: isNaN(val) ? 0 : val,
                                                })
                                            }}
                                            placeholder="0"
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
                                            value={addForm.unit_price === 0 ? '' : addForm.unit_price}
                                            onChange={(e) => {
                                                const val = parseFloat(e.target.value)
                                                setAddForm({
                                                    ...addForm,
                                                    unit_price: isNaN(val) ? 0 : val,
                                                })
                                            }}
                                            placeholder="0.00"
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

                    {/* ── Sección 3: Detalle ────────────────────────────── */}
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
                                            <TableHead className="text-center w-24">Cantidad</TableHead>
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
                                                    {new Date(row.expiration_date + 'T00:00:00')
                                                        .toLocaleDateString('es-PE')}
                                                </TableCell>
                                                <TableCell className="text-center">
                                                    <Input
                                                        type="number"
                                                        min="1"
                                                        className="h-7 w-16 text-center text-sm mx-auto"
                                                        value={row.quantity}
                                                        onChange={(e) => updateDetailQty(i, e.target.value)}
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
                                    <div className="flex items-center gap-6 text-sm text-gray-500">
                                        <span>
                                            Total ítems:{' '}
                                            <span className="font-semibold text-gray-900">
                                                {totalItems}
                                            </span>
                                        </span>
                                        <span>
                                            Total cantidad:{' '}
                                            <span className="font-semibold text-gray-900">
                                                {totalQuantity}
                                            </span>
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

                    {/* ── Footer ────────────────────────────────────────── */}
                    <div className="flex items-center justify-between p-4 border-t bg-gray-50">
                        <div className="flex items-center gap-2">
                            <Checkbox
                                id="auto-confirm"
                                checked={autoConfirm}
                                onCheckedChange={(val) => setAutoConfirm(val as boolean)}
                            />
                            <label htmlFor="auto-confirm" className="text-sm text-gray-600 cursor-pointer">
                                Confirmar ingreso al guardar (actualiza stock inmediatamente)
                            </label>
                        </div>
                        <div className="flex items-center gap-4">
                            <Button variant="outline" onClick={() => router.get('/entries')}>
                                Cancelar
                            </Button>
                            <Button
                                onClick={handleSubmit}
                                disabled={processing || details.length === 0}
                                className="min-w-36"
                            >
                                {processing ? 'Guardando...' : 'Guardar Ingreso'}
                            </Button>
                        </div>
                    </div>
                </div>
            </div>
        </>
    )
}