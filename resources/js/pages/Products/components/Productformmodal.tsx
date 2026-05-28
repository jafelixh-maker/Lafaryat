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
import { Textarea } from '@/components/ui/textarea'
import type { Product, SelectOption } from '@/types'

interface Props {
    open: boolean
    onOpenChange: (open: boolean) => void
    product: Product | null
    categories: SelectOption[]
    laboratories: SelectOption[]
}

export function ProductFormModal({ open, onOpenChange, product, categories, laboratories }: Props) {
    const isEditing = !!product

    const { data, setData, post, put, processing, errors, reset, clearErrors } = useForm({
        category_id: '',
        laboratory_id: '',
        name: '',
        sku: '',
        barcode: '',
        purchase_price: '',
        sale_price: '',
        min_stock: '0',
        description: '',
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
                purchase_price: product.purchase_price,
                sale_price: product.sale_price,
                min_stock: product.min_stock.toString(),
                description: product.description ?? '',
                is_active: product.is_active,
            })
        } else {
            reset()
        }

        clearErrors()
    }, [product, open])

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
            <DialogContent className="sm:max-w-lg">
                <DialogHeader>
                    <DialogTitle>
                        {isEditing ? 'Editar producto' : 'Nuevo producto'}
                    </DialogTitle>
                </DialogHeader>

                <form onSubmit={handleSubmit} className="space-y-4">
                    {/* Nombre */}
                    <div className="space-y-1.5">
                        <Label htmlFor="prod-name">
                            Nombre <span className="text-red-500">*</span>
                        </Label>
                        <Input
                            id="prod-name"
                            value={data.name}
                            onChange={(e) => setData('name', e.target.value)}
                            placeholder="Ej: Amoxicilina 500mg Cápsulas x 12"
                            autoFocus
                        />
                        {errors.name && <p className="text-sm text-red-600">{errors.name}</p>}
                    </div>

                    {/* Categoría y Laboratorio */}
                    <div className="grid grid-cols-2 gap-3">
                        <div className="space-y-1.5">
                            <Label>Categoría <span className="text-red-500">*</span></Label>
                            <Select
                                value={data.category_id}
                                onValueChange={(v) => setData('category_id', v)}
                            >
                                <SelectTrigger className='w-full'>
                                    <SelectValue placeholder="Seleccionar" />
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
                                <SelectTrigger className='w-full'>
                                    <SelectValue placeholder="Seleccionar" />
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

                    {/* SKU y Código de barras */}
                    <div className="grid grid-cols-2 gap-3">
                        <div className="space-y-1.5">
                            <Label htmlFor="prod-sku">SKU</Label>
                            <Input
                                id="prod-sku"
                                value={data.sku}
                                onChange={(e) => setData('sku', e.target.value)}
                                placeholder="Código interno"
                            />
                            {errors.sku && <p className="text-sm text-red-600">{errors.sku}</p>}
                        </div>
                        <div className="space-y-1.5">
                            <Label htmlFor="prod-barcode">Código de barras</Label>
                            <Input
                                id="prod-barcode"
                                value={data.barcode}
                                onChange={(e) => setData('barcode', e.target.value)}
                                placeholder="7501234567890"
                            />
                            {errors.barcode && <p className="text-sm text-red-600">{errors.barcode}</p>}
                        </div>
                    </div>

                    {/* Precios */}
                    <div className="grid grid-cols-2 gap-3">
                        <div className="space-y-1.5">
                            <Label htmlFor="prod-purchase">
                                Precio compra (S/) <span className="text-red-500">*</span>
                            </Label>
                            <Input
                                id="prod-purchase"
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
                            <Label htmlFor="prod-sale">
                                Precio venta (S/) <span className="text-red-500">*</span>
                            </Label>
                            <Input
                                id="prod-sale"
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

                    {/* Stock mínimo */}
                    <div className="space-y-1.5">
                        <Label htmlFor="prod-min-stock">
                            Stock mínimo <span className="text-red-500">*</span>
                        </Label>
                        <Input
                            id="prod-min-stock"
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

                    {/* Descripción */}
                    <div className="space-y-1.5">
                        <Label htmlFor="prod-desc">Descripción</Label>
                        <Textarea
                            id="prod-desc"
                            value={data.description}
                            onChange={(e) => setData('description', e.target.value)}
                            placeholder="Descripción opcional del producto..."
                            rows={3}
                        />
                    </div>

                    {/* Activo */}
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

                    <DialogFooter>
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