import { Head, router } from '@inertiajs/react'
import { Search, Trash2, ArrowLeft, ShoppingCart } from 'lucide-react'
import { useState, useRef } from 'react'
import { StatusBadge } from '@/components/StatusBadge'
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
import type { SelectOption, PageProps, Product, Batch } from '@/types'

interface Props extends PageProps {
    categories: SelectOption[]
}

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

const DOC_TYPES = [
    { value: 'dni', label: 'DNI' },
    { value: 'ruc', label: 'RUC' },
    { value: 'ce', label: 'Carné de Extranjería' },
    { value: 'passport', label: 'Pasaporte' },
    { value: 'other', label: 'Otro' },
]

const DEPARTURE_TYPES = [
    { value: 'sale', label: 'Venta directa' },
    { value: 'transfer', label: 'Transferencia / Despacho' },
    { value: 'loss', label: 'Merma' },
    { value: 'expired', label: 'Baja por vencimiento' },
]

export default function DepartureCreate({ categories }: Props) {
    // ── Cabecera ───────────────────────────────────────────────────────────
    const [form, setForm] = useState({
        departure_type: 'sale',
        departure_date: new Date().toISOString().split('T')[0],
        customer_document_type: 'dni',
        customer_document: '',
        customer_name: '',
        notes: '',
    })

    // ── Buscador ───────────────────────────────────────────────────────────
    const [query, setQuery] = useState('')
    const [searchResults, setSearchResults] = useState<Product[]>([])
    const [searching, setSearching] = useState(false)
    const [selectedProduct, setSelectedProduct] = useState<Product | null>(null)
    const [activeCategoryId, setActiveCategoryId] = useState<number | null>(null)
    const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null)

    // ── Carrito ────────────────────────────────────────────────────────────
    const [cart, setCart] = useState<CartItem[]>([])
    const [errors, setErrors] = useState<Record<string, string>>({})
    const [processing, setProcessing] = useState(false)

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
        setErrors({})
    }

    // ── Seleccionar lote y agregar al carrito ──────────────────────────────
    function handleSelectBatch(batch: Batch) {
        if (!selectedProduct) {
            return
        }

        // Si ya existe en el carrito ese producto+lote, incrementa cantidad
        const existingIdx = cart.findIndex(
            (c) => c.product_id === selectedProduct.id && c.batch_id === batch.id
        )

        if (existingIdx >= 0) {
            updateCartQty(existingIdx, cart[existingIdx].quantity + 1)
            setQuery('')
            setSelectedProduct(null)

            return
        }

        setCart((prev) => [
            ...prev,
            {
                product_id: selectedProduct.id,
                product_name: selectedProduct.name,
                product_sku: selectedProduct.sku,
                batch_id: batch.id,
                batch_number: batch.batch_number,
                expiration_date: batch.expiration_date,
                available_qty: batch.current_quantity,
                quantity: 1,
                unit_price: parseFloat(selectedProduct.sale_price) || 0,
            },
        ])

        setQuery('')
        setSelectedProduct(null)
        setErrors({})
    }

    function updateCartQty(index: number, value: string | number) {
        const qty = typeof value === 'string' ? parseInt(value) : value

        if (isNaN(qty) || qty < 1) {
            return
        }

        setCart((prev) =>
            prev.map((item, i) => i === index ? { ...item, quantity: qty } : item)
        )
    }

    function updateCartPrice(index: number, value: string) {
        const price = parseFloat(value)
        setCart((prev) =>
            prev.map((item, i) => i === index ? { ...item, unit_price: isNaN(price) ? 0 : price } : item)
        )
    }

    function removeFromCart(index: number) {
        setCart((prev) => prev.filter((_, i) => i !== index))
    }

    // ── Totales ────────────────────────────────────────────────────────────
    const totalItems = cart.length
    const totalQuantity = cart.reduce((sum, c) => sum + c.quantity, 0)
    const totalAmount = cart.reduce((sum, c) => sum + c.quantity * c.unit_price, 0)
    const isSale = form.departure_type === 'sale'

    // ── Submit ─────────────────────────────────────────────────────────────
    function handleSubmit() {
        const newErrors: Record<string, string> = {}

        if (cart.length === 0) {
            newErrors.cart = 'Agrega al menos un producto al carrito.'
        }

        if (isSale && !form.customer_document) {
            newErrors.customer_document = 'El documento del cliente es obligatorio para ventas.'
        }

        // Validar que no exceda stock disponible
        for (const item of cart) {
            if (item.quantity > item.available_qty) {
                newErrors.cart = `Stock insuficiente: "${item.product_name}" lote ${item.batch_number} solo tiene ${item.available_qty} unidades.`
                break
            }
        }

        if (Object.keys(newErrors).length > 0) {
            setErrors(newErrors)

            return
        }

        setProcessing(true)
        router.post('/departures', {
            departure_type: form.departure_type,
            departure_date: form.departure_date,
            customer_document_type: isSale ? form.customer_document_type : null,
            customer_document: isSale ? form.customer_document || null : null,
            customer_name: isSale ? form.customer_name || null : null,
            notes: form.notes || null,
            details: cart.map((item) => ({
                product_id: item.product_id,
                batch_id: item.batch_id,
                quantity: item.quantity,
                unit_price: item.unit_price,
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
            <Head title="Nueva salida" />

            <div className="flex flex-col gap-0 p-6">

                {/* Título */}
                <div className="flex items-center gap-3 mb-6">
                    <Button variant="ghost" size="sm" onClick={() => router.get('/departures')}>
                        <ArrowLeft className="h-4 w-4" />
                    </Button>
                    <h1 className="text-xl font-bold text-gray-900">
                        Salida de Medicamentos
                    </h1>
                </div>

                <div className="border rounded-lg overflow-visible bg-white shadow-sm">

                    {/* ── Sección 1: Datos de la salida ─────────────────── */}
                    <div className="p-4 border-b bg-gray-50">
                        <div className="grid grid-cols-3 gap-4">
                            <div className="space-y-1.5">
                                <Label>Fecha de salida</Label>
                                <Input
                                    type="date"
                                    value={form.departure_date}
                                    onChange={(e) => setForm({ ...form, departure_date: e.target.value })}
                                />
                            </div>

                            <div className="space-y-1.5">
                                <Label>Tipo de salida <span className="text-red-500">*</span></Label>
                                <Select
                                    value={form.departure_type}
                                    onValueChange={(v) => setForm({ ...form, departure_type: v })}
                                >
                                    <SelectTrigger>
                                        <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent>
                                        {DEPARTURE_TYPES.map((t) => (
                                            <SelectItem key={t.value} value={t.value}>
                                                {t.label}
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            </div>

                            {/* Datos del cliente — solo si es venta */}
                            {isSale && (
                                <>
                                    <div className="space-y-1.5">
                                        <Label>Tipo de documento</Label>
                                        <Select
                                            value={form.customer_document_type}
                                            onValueChange={(v) => setForm({ ...form, customer_document_type: v })}
                                        >
                                            <SelectTrigger>
                                                <SelectValue />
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
                                        <Label>
                                            Nº documento <span className="text-red-500">*</span>
                                        </Label>
                                        <Input
                                            value={form.customer_document}
                                            onChange={(e) => setForm({ ...form, customer_document: e.target.value })}
                                            placeholder="12345678"
                                            maxLength={15}
                                        />
                                        {errors.customer_document && (
                                            <p className="text-xs text-red-600">{errors.customer_document}</p>
                                        )}
                                    </div>

                                    <div className="space-y-1.5">
                                        <Label>Nombre del cliente</Label>
                                        <Input
                                            value={form.customer_name}
                                            onChange={(e) => setForm({ ...form, customer_name: e.target.value })}
                                            placeholder="Nombre completo o razón social"
                                        />
                                    </div>
                                </>
                            )}

                            <div className={isSale ? 'col-span-3' : 'col-span-2'}>
                                <div className="space-y-1.5">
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
                    </div>

                    {/* ── Sección 2: Buscar medicamento ─────────────────── */}
                    <div className="p-4 border-b">
                        <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-3">
                            Buscar Medicamento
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

                            {/* Dropdown de productos */}
                            {(searchResults.length > 0 || searching) && (
                                <div className="absolute z-50 top-full left-0 right-0 mt-1 bg-white border rounded-lg shadow-lg max-h-52 overflow-y-auto">
                                    {searching && (
                                        <p className="px-3 py-2 text-sm text-gray-400">Buscando...</p>
                                    )}
                                    {!searching && searchResults.map((p) => (
                                        <button
                                            key={p.id}
                                            type="button"
                                            disabled={p.current_stock <= 0}
                                            onClick={() => handleSelectProduct(p)}
                                            className="w-full flex items-center justify-between px-3 py-2 hover:bg-gray-50 text-left text-sm border-b last:border-0 disabled:opacity-40 disabled:cursor-not-allowed"
                                        >
                                            <div>
                                                <span className="font-medium text-gray-900">{p.name}</span>
                                                {p.sku && (
                                                    <span className="text-gray-400 ml-2 text-xs">{p.sku}</span>
                                                )}
                                            </div>
                                            <Badge
                                                variant={p.current_stock > 0 ? 'secondary' : 'outline'}
                                                className="text-xs ml-2 shrink-0"
                                            >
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

                        {/* Lotes del producto seleccionado */}
                        {selectedProduct && (
                            <div className="bg-blue-50 border border-blue-100 rounded-lg p-3">
                                <p className="text-sm font-medium text-blue-800 mb-2">
                                    Selecciona un lote de{' '}
                                    <span className="font-bold">{selectedProduct.name}</span>
                                </p>

                                {(selectedProduct.active_batches ?? []).length === 0 ? (
                                    <p className="text-sm text-gray-500 italic">
                                        No hay lotes con stock disponible para este producto.
                                    </p>
                                ) : (
                                    <div className="space-y-1">
                                        {(selectedProduct.active_batches ?? []).map((batch) => (
                                            <button
                                                key={batch.id}
                                                type="button"
                                                onClick={() => handleSelectBatch(batch)}
                                                className="w-full flex items-center justify-between px-3 py-2 bg-white rounded-lg border hover:border-blue-400 hover:bg-blue-50 transition-colors text-left"
                                            >
                                                <div className="flex items-center gap-4">
                                                    <span className="font-mono font-medium text-sm text-gray-900">
                                                        {batch.batch_number}
                                                    </span>
                                                    <span className="text-xs text-gray-500">
                                                        Vence: {new Date(batch.expiration_date + 'T00:00:00')
                                                            .toLocaleDateString('es-PE')}
                                                    </span>
                                                </div>
                                                <div className="flex items-center gap-2">
                                                    <Badge variant="secondary" className="text-xs">
                                                        Disponible: {batch.current_quantity}
                                                    </Badge>
                                                    <StatusBadge status={batch.status} />
                                                </div>
                                            </button>
                                        ))}
                                    </div>
                                )}
                            </div>
                        )}
                    </div>

                    {/* ── Sección 3: Carrito ────────────────────────────── */}
                    <div className="p-4">
                        <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-3">
                            Detalle de Medicamentos a Despachar
                        </p>

                        {errors.cart && (
                            <p className="text-sm text-red-600 mb-2">{errors.cart}</p>
                        )}

                        {cart.length === 0 ? (
                            <div className="flex flex-col items-center justify-center py-10 border-2 border-dashed rounded-lg text-gray-300">
                                <ShoppingCart className="h-10 w-10 mb-2" />
                                <p className="text-sm">Busca productos y selecciona un lote para agregarlos</p>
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
                                            <TableHead className="text-center w-28">Cantidad</TableHead>
                                            <TableHead className="text-right w-28">P. Venta (S/)</TableHead>
                                            <TableHead className="text-right">Subtotal</TableHead>
                                            <TableHead className="w-10" />
                                        </TableRow>
                                    </TableHeader>
                                    <TableBody>
                                        {cart.map((item, i) => {
                                            const overStock = item.quantity > item.available_qty

                                            return (
                                                <TableRow
                                                    key={i}
                                                    className={`text-sm ${overStock ? 'bg-red-50' : ''}`}
                                                >
                                                    <TableCell className="text-gray-400 text-xs">
                                                        {i + 1}
                                                    </TableCell>
                                                    <TableCell>
                                                        <p className="font-medium text-gray-900">
                                                            {item.product_name}
                                                        </p>
                                                        {item.product_sku && (
                                                            <p className="text-xs text-gray-400">
                                                                {item.product_sku}
                                                            </p>
                                                        )}
                                                    </TableCell>
                                                    <TableCell className="font-mono text-sm">
                                                        {item.batch_number}
                                                    </TableCell>
                                                    <TableCell className="text-gray-700">
                                                        {new Date(item.expiration_date + 'T00:00:00')
                                                            .toLocaleDateString('es-PE')}
                                                    </TableCell>
                                                    <TableCell>
                                                        <div className="flex flex-col items-center gap-0.5">
                                                            <Input
                                                                type="number"
                                                                min="1"
                                                                max={item.available_qty}
                                                                className={`h-7 w-20 text-center text-sm mx-auto ${overStock ? 'border-red-400' : ''}`}
                                                                value={item.quantity}
                                                                onChange={(e) => updateCartQty(i, e.target.value)}
                                                            />
                                                            <span className="text-xs text-gray-400">
                                                                máx: {item.available_qty}
                                                            </span>
                                                            {overStock && (
                                                                <span className="text-xs text-red-600 font-medium">
                                                                    Sin stock
                                                                </span>
                                                            )}
                                                        </div>
                                                    </TableCell>
                                                    <TableCell>
                                                        <Input
                                                            type="number"
                                                            step="0.01"
                                                            min="0"
                                                            className="h-7 w-24 text-right text-sm ml-auto"
                                                            value={item.unit_price === 0 ? '' : item.unit_price}
                                                            onChange={(e) => updateCartPrice(i, e.target.value)}
                                                            placeholder="0.00"
                                                        />
                                                    </TableCell>
                                                    <TableCell className="text-right font-medium">
                                                        S/ {(item.quantity * item.unit_price).toFixed(2)}
                                                    </TableCell>
                                                    <TableCell>
                                                        <Button
                                                            type="button"
                                                            variant="ghost"
                                                            size="sm"
                                                            className="h-7 w-7 p-0 text-red-400 hover:text-red-600"
                                                            onClick={() => removeFromCart(i)}
                                                        >
                                                            <Trash2 className="h-4 w-4" />
                                                        </Button>
                                                    </TableCell>
                                                </TableRow>
                                            )
                                        })}
                                    </TableBody>
                                </Table>

                                {/* Totales */}
                                <div className="flex items-center justify-between mt-3 pt-3 border-t">
                                    <div className="flex items-center gap-6 text-sm text-gray-500">
                                        <span>
                                            Total ítems:{' '}
                                            <span className="font-semibold text-gray-900">{totalItems}</span>
                                        </span>
                                        <span>
                                            Total cantidad:{' '}
                                            <span className="font-semibold text-gray-900">{totalQuantity}</span>
                                        </span>
                                    </div>
                                    <div className="text-right">
                                        <p className="text-xs text-gray-500">Total de la salida</p>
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
                        <Button variant="outline" onClick={() => router.get('/departures')}>
                            Cancelar
                        </Button>
                        <Button
                            onClick={handleSubmit}
                            disabled={processing || cart.length === 0}
                            className="min-w-36"
                        >
                            {processing ? 'Guardando...' : 'Guardar Salida'}
                        </Button>
                    </div>
                </div>
            </div>
        </>
    )
}