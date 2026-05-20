import { useForm } from '@inertiajs/react'
import { useEffect } from 'react'
import { Button } from '@/components/ui/button'
import {
    Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
    Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@/components/ui/select'
import { Switch } from '@/components/ui/switch'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Textarea } from '@/components/ui/textarea'
import type { Product, SelectOption } from '@/types'

interface Props {
    open: boolean
    onOpenChange: (open: boolean) => void
    product: Product | null
    categories: SelectOption[]
    laboratories: SelectOption[]
}

const UNIT_MEASURES = ['Unidad', 'Caja', 'Frasco', 'Blíster', 'Ampolla', 'Sachet', 'Tubo', 'Rollo']
const PRESENTATIONS = ['Tabletas', 'Cápsulas', 'Jarabe', 'Suspensión', 'Inyectable', 'Crema', 'Gel', 'Gotas', 'Spray', 'Parche', 'Supositorio', 'Solución']

export function ProductFormModal({ open, onOpenChange, product, categories, laboratories }: Props) {
    const isEditing = !!product

    const { data, setData, post, put, processing, errors, reset, clearErrors } = useForm({
        category_id: '',
        laboratory_id: '',
        name: '',
        sku: '',
        barcode: '',
        active_ingredient: '',
        presentation: '',
        concentration: '',
        unit_measure: '',
        purchase_price: '',
        sale_price: '',
        min_stock: '0',
        description: '',
        requires_prescription: false,
        is_active: true,
    })

    useEffect(() => {
        if (product) {
            setData({
                category_id: product.category_id.toString(),
                laboratory_id: product.laboratory_id.toString(),
                name: product.name,
                sku: product.sku ?? '',
                barcode: product.barcode ?? '',
                active_ingredient: product.active_ingredient ?? '',
                presentation: product.presentation ?? '',
                concentration: product.concentration ?? '',
                unit_measure: product.unit_measure,
                purchase_price: product.purchase_price,
                sale_price: product.sale_price,
                min_stock: product.min_stock.toString(),
                description: product.description ?? '',
                requires_prescription: product.requires_prescription,
                is_active: product.is_active,
            })
        } else {
            reset()
        }

        clearErrors()
    }, [product, open, reset, setData, clearErrors])

    function handleSubmit(e: React.FormEvent) {
        e.preventDefault()

        if (isEditing) {
            put(`/products/${product!.id}`, { onSuccess: () => onOpenChange(false) })
        } else {
            post('/products', { onSuccess: () => onOpenChange(false) })
        }
    }

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="sm:max-w-2xl max-h-[90vh] overflow-y-auto">
                <DialogHeader>
                    <DialogTitle>
                        {isEditing ? 'Editar producto' : 'Nuevo producto'}
                    </DialogTitle>
                </DialogHeader>

                <form onSubmit={handleSubmit}>
                    <Tabs defaultValue="general" className="space-y-4 flex! flex-col!">
                        <TabsList className="grid grid-cols-3">
                            <TabsTrigger value="general">General</TabsTrigger>
                            <TabsTrigger value="details">Detalles</TabsTrigger>
                            <TabsTrigger value="pricing">Precios y stock</TabsTrigger>
                        </TabsList>

                        {/* TAB: General */}
                        <TabsContent value="general" className="space-y-4">
                            <div className="space-y-1.5">
                                <Label>Nombre <span className="text-red-500">*</span></Label>
                                <Input
                                    value={data.name}
                                    onChange={(e) => setData('name', e.target.value)}
                                    placeholder="Ej: Amoxicilina 500mg"
                                    autoFocus
                                />
                                {errors.name && <p className="text-sm text-red-600">{errors.name}</p>}
                            </div>

                            <div className="grid grid-cols-2 gap-3">
                                <div className="space-y-1.5">
                                    <Label>Categoría <span className="text-red-500">*</span></Label>
                                    <Select
                                        value={data.category_id}
                                        onValueChange={(v) => setData('category_id', v)}
                                    >
                                        <SelectTrigger>
                                            <SelectValue placeholder="Seleccionar categoría" />
                                        </SelectTrigger>
                                        <SelectContent>
                                            {categories.map((c) => (
                                                <SelectItem key={c.id} value={c.id.toString()}>
                                                    {c.name}
                                                </SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                    {errors.category_id && <p className="text-sm text-red-600">{errors.category_id}</p>}
                                </div>

                                <div className="space-y-1.5">
                                    <Label>Laboratorio <span className="text-red-500">*</span></Label>
                                    <Select
                                        value={data.laboratory_id}
                                        onValueChange={(v) => setData('laboratory_id', v)}
                                    >
                                        <SelectTrigger>
                                            <SelectValue placeholder="Seleccionar laboratorio" />
                                        </SelectTrigger>
                                        <SelectContent>
                                            {laboratories.map((l) => (
                                                <SelectItem key={l.id} value={l.id.toString()}>
                                                    {l.name}
                                                </SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                    {errors.laboratory_id && <p className="text-sm text-red-600">{errors.laboratory_id}</p>}
                                </div>
                            </div>

                            <div className="grid grid-cols-2 gap-3">
                                <div className="space-y-1.5">
                                    <Label>SKU</Label>
                                    <Input
                                        value={data.sku}
                                        onChange={(e) => setData('sku', e.target.value)}
                                        placeholder="Código interno"
                                    />
                                    {errors.sku && <p className="text-sm text-red-600">{errors.sku}</p>}
                                </div>
                                <div className="space-y-1.5">
                                    <Label>Código de barras</Label>
                                    <Input
                                        value={data.barcode}
                                        onChange={(e) => setData('barcode', e.target.value)}
                                        placeholder="7501234567890"
                                    />
                                    {errors.barcode && <p className="text-sm text-red-600">{errors.barcode}</p>}
                                </div>
                            </div>

                            <div className="space-y-1.5">
                                <Label>Descripción</Label>
                                <Textarea
                                    value={data.description}
                                    onChange={(e) => setData('description', e.target.value)}
                                    placeholder="Descripción del producto..."
                                    rows={3}
                                />
                            </div>
                        </TabsContent>

                        {/* TAB: Detalles farmacéuticos */}
                        <TabsContent value="details" className="space-y-4">
                            <div className="space-y-1.5">
                                <Label>Principio activo</Label>
                                <Input
                                    value={data.active_ingredient}
                                    onChange={(e) => setData('active_ingredient', e.target.value)}
                                    placeholder="Ej: Amoxicilina trihidrato"
                                />
                            </div>

                            <div className="grid grid-cols-2 gap-3">
                                <div className="space-y-1.5">
                                    <Label>Presentación</Label>
                                    <Select
                                        value={data.presentation}
                                        onValueChange={(v) => setData('presentation', v)}
                                    >
                                        <SelectTrigger>
                                            <SelectValue placeholder="Seleccionar presentación" />
                                        </SelectTrigger>
                                        <SelectContent>
                                            {PRESENTATIONS.map((p) => (
                                                <SelectItem key={p} value={p}>{p}</SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                </div>
                                <div className="space-y-1.5">
                                    <Label>Concentración</Label>
                                    <Input
                                        value={data.concentration}
                                        onChange={(e) => setData('concentration', e.target.value)}
                                        placeholder="Ej: 500mg, 250ml"
                                    />
                                </div>
                            </div>

                            <div className="space-y-1.5">
                                <Label>Unidad de medida <span className="text-red-500">*</span></Label>
                                <Select
                                    value={data.unit_measure}
                                    onValueChange={(v) => setData('unit_measure', v)}
                                >
                                    <SelectTrigger>
                                        <SelectValue placeholder="Seleccionar unidad" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        {UNIT_MEASURES.map((u) => (
                                            <SelectItem key={u} value={u}>{u}</SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                                {errors.unit_measure && <p className="text-sm text-red-600">{errors.unit_measure}</p>}
                            </div>

                            <div className="flex items-center justify-between rounded-lg border p-3 bg-gray-50">
                                <div>
                                    <p className="text-sm font-medium text-gray-900">Requiere receta médica</p>
                                    <p className="text-xs text-gray-500">
                                        Se mostrará una advertencia al despachar este producto
                                    </p>
                                </div>
                                <Switch
                                    checked={data.requires_prescription}
                                    onCheckedChange={(val) => setData('requires_prescription', val)}
                                />
                            </div>
                        </TabsContent>

                        {/* TAB: Precios y stock */}
                        <TabsContent value="pricing" className="space-y-4">
                            <div className="grid grid-cols-2 gap-3">
                                <div className="space-y-1.5">
                                    <Label>Precio de compra (S/) <span className="text-red-500">*</span></Label>
                                    <Input
                                        type="number"
                                        step="0.01"
                                        min="0"
                                        value={data.purchase_price}
                                        onChange={(e) => setData('purchase_price', e.target.value)}
                                        placeholder="0.00"
                                    />
                                    {errors.purchase_price && <p className="text-sm text-red-600">{errors.purchase_price}</p>}
                                </div>
                                <div className="space-y-1.5">
                                    <Label>Precio de venta (S/) <span className="text-red-500">*</span></Label>
                                    <Input
                                        type="number"
                                        step="0.01"
                                        min="0"
                                        value={data.sale_price}
                                        onChange={(e) => setData('sale_price', e.target.value)}
                                        placeholder="0.00"
                                    />
                                    {errors.sale_price && <p className="text-sm text-red-600">{errors.sale_price}</p>}
                                </div>
                            </div>

                            <div className="space-y-1.5">
                                <Label>Stock mínimo (alerta) <span className="text-red-500">*</span></Label>
                                <Input
                                    type="number"
                                    min="0"
                                    value={data.min_stock}
                                    onChange={(e) => setData('min_stock', e.target.value)}
                                    placeholder="0"
                                />
                                <p className="text-xs text-gray-500">
                                    Se mostrará una alerta cuando el stock llegue a esta cantidad
                                </p>
                                {errors.min_stock && <p className="text-sm text-red-600">{errors.min_stock}</p>}
                            </div>

                            <div className="flex items-center justify-between rounded-lg border p-3 bg-gray-50">
                                <div>
                                    <p className="text-sm font-medium text-gray-900">Producto activo</p>
                                    <p className="text-xs text-gray-500">
                                        Los inactivos no aparecen en ingresos ni salidas
                                    </p>
                                </div>
                                <Switch
                                    checked={data.is_active}
                                    onCheckedChange={(val) => setData('is_active', val)}
                                />
                            </div>
                        </TabsContent>
                    </Tabs>

                    <DialogFooter className="mt-6">
                        <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
                            Cancelar
                        </Button>
                        <Button type="submit" disabled={processing}>
                            {processing ? 'Guardando...' : isEditing ? 'Actualizar' : 'Crear producto'}
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    )
}