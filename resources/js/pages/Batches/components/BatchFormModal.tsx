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
import type { Batch, SelectOption } from '@/types'

interface Props {
    open: boolean
    onOpenChange: (open: boolean) => void
    batch: Batch | null
    products: SelectOption[]
}

const BATCH_STATUSES = [
    { value: 'active', label: 'Activo' },
    { value: 'expired', label: 'Vencido' },
    { value: 'depleted', label: 'Agotado' },
    { value: 'recalled', label: 'Retirado' },
]

export function BatchFormModal({ open, onOpenChange, batch, products }: Props) {
    const isEditing = !!batch

    const { data, setData, post, put, processing, errors, reset, clearErrors } = useForm({
        product_id: '',
        batch_number: '',
        manufacturing_date: '',
        expiration_date: '',
        initial_quantity: '',
        // Solo en edición
        status: 'active',
    })

    useEffect(() => {
        if (batch) {
            setData({
                product_id: batch.product_id.toString(),
                batch_number: batch.batch_number,
                manufacturing_date: batch.manufacturing_date ?? '',
                expiration_date: batch.expiration_date ?? '',
                initial_quantity: batch.initial_quantity.toString(),
                status: batch.status,
            })
        } else {
            reset()
        }

        clearErrors()
    }, [batch, open, reset, setData, clearErrors])

    function handleSubmit(e: React.FormEvent) {
        e.preventDefault()

        if (isEditing) {
            put(`/batches/${batch!.id}`, { onSuccess: () => onOpenChange(false) })
        } else {
            post('/batches', { onSuccess: () => onOpenChange(false) })
        }
    }

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="sm:max-w-md">
                <DialogHeader>
                    <DialogTitle>
                        {isEditing ? 'Editar lote' : 'Nuevo lote'}
                    </DialogTitle>
                </DialogHeader>

                <form onSubmit={handleSubmit} className="space-y-4">
                    {/* Producto — solo en creación */}
                    {!isEditing && (
                        <div className="space-y-1.5">
                            <Label>Producto <span className="text-red-500">*</span></Label>
                            <Select
                                value={data.product_id}
                                onValueChange={(v) => setData('product_id', v)}
                            >
                                <SelectTrigger>
                                    <SelectValue placeholder="Seleccionar producto" />
                                </SelectTrigger>
                                <SelectContent>
                                    {products.map((p) => (
                                        <SelectItem key={p.id} value={p.id.toString()}>
                                            {p.name}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                            {errors.product_id && <p className="text-sm text-red-600">{errors.product_id}</p>}
                        </div>
                    )}

                    {/* Número de lote */}
                    <div className="space-y-1.5">
                        <Label htmlFor="batch-number">
                            Nº de lote <span className="text-red-500">*</span>
                        </Label>
                        <Input
                            id="batch-number"
                            value={data.batch_number}
                            onChange={(e) => setData('batch_number', e.target.value)}
                            placeholder="Ej: BX-2024-001"
                            autoFocus
                        />
                        {errors.batch_number && <p className="text-sm text-red-600">{errors.batch_number}</p>}
                    </div>

                    {/* Fechas */}
                    <div className="grid grid-cols-2 gap-3">
                        <div className="space-y-1.5">
                            <Label htmlFor="mfg-date">Fecha de fabricación</Label>
                            <Input
                                id="mfg-date"
                                type="date"
                                value={data.manufacturing_date}
                                onChange={(e) => setData('manufacturing_date', e.target.value)}
                            />
                            {errors.manufacturing_date && <p className="text-sm text-red-600">{errors.manufacturing_date}</p>}
                        </div>
                        <div className="space-y-1.5">
                            <Label htmlFor="exp-date">
                                Fecha de vencimiento <span className="text-red-500">*</span>
                            </Label>
                            <Input
                                id="exp-date"
                                type="date"
                                value={data.expiration_date}
                                onChange={(e) => setData('expiration_date', e.target.value)}
                            />
                            {errors.expiration_date && <p className="text-sm text-red-600">{errors.expiration_date}</p>}
                        </div>
                    </div>

                    {/* Cantidad inicial — solo en creación */}
                    {!isEditing && (
                        <div className="space-y-1.5">
                            <Label htmlFor="initial-qty">
                                Cantidad inicial <span className="text-red-500">*</span>
                            </Label>
                            <Input
                                id="initial-qty"
                                type="number"
                                min="1"
                                value={data.initial_quantity}
                                onChange={(e) => setData('initial_quantity', e.target.value)}
                                placeholder="0"
                            />
                            <p className="text-xs text-gray-500">
                                La cantidad solo puede modificarse mediante ingresos y salidas
                            </p>
                            {errors.initial_quantity && <p className="text-sm text-red-600">{errors.initial_quantity}</p>}
                        </div>
                    )}

                    {/* Estado — solo en edición */}
                    {isEditing && (
                        <div className="space-y-1.5">
                            <Label>Estado</Label>
                            <Select
                                value={data.status}
                                onValueChange={(v) => setData('status', v)}
                            >
                                <SelectTrigger>
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                    {BATCH_STATUSES.map((s) => (
                                        <SelectItem key={s.value} value={s.value}>
                                            {s.label}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                            {errors.status && <p className="text-sm text-red-600">{errors.status}</p>}
                        </div>
                    )}

                    <DialogFooter>
                        <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
                            Cancelar
                        </Button>
                        <Button type="submit" disabled={processing}>
                            {processing ? 'Guardando...' : isEditing ? 'Actualizar' : 'Crear lote'}
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    )
}