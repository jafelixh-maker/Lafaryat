import { useForm } from '@inertiajs/react'
import { useEffect } from 'react'
import { Button } from '@/components/ui/button'
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogFooter,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select'
import { Switch } from '@/components/ui/switch'
import { Textarea } from '@/components/ui/textarea'
import type { Category, SelectOption } from '@/types'

interface Props {
    open: boolean
    onOpenChange: (open: boolean) => void
    category: Category | null
    parentOptions: SelectOption[]
}

export function CategoryFormModal({ open, onOpenChange, category, parentOptions }: Props) {
    const isEditing = !!category

    const { data, setData, post, put, processing, errors, reset, clearErrors } = useForm({
        parent_id: '',
        name: '',
        description: '',
        is_active: true,
    })

    // Rellena el formulario al editar
    useEffect(() => {
        if (category) {
            setData({
                parent_id: category.parent_id?.toString() ?? '',
                name: category.name,
                description: category.description ?? '',
                is_active: category.is_active,
            })
        } else {
            reset()
        }

        clearErrors()
    }, [category, open, reset, clearErrors, setData],)

    function handleSubmit(e: React.FormEvent) {
        e.preventDefault()

        if (isEditing) {
            put(`/categories/${category!.id}`, {
                onSuccess: () => onOpenChange(false),
            })
        } else {
            post('/categories', {
                onSuccess: () => onOpenChange(false),
            })
        }
    }

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="sm:max-w-md">
                <DialogHeader>
                    <DialogTitle>
                        {isEditing ? 'Editar categoría' : 'Nueva categoría'}
                    </DialogTitle>
                </DialogHeader>

                <form onSubmit={handleSubmit} className="space-y-4">
                    {/* Categoría padre */}
                    <div className="space-y-1.5">
                        <Label>Categoría padre</Label>
                        <Select
                            value={data.parent_id}
                            onValueChange={(val) => setData('parent_id', val === 'none' ? '' : val)}
                        >
                            <SelectTrigger className='w-full'>
                                <SelectValue placeholder="Sin categoría padre (raíz)" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="none">Sin categoría padre (raíz)</SelectItem>
                                {parentOptions
                                    .filter((p) => p.id !== category?.id)
                                    .map((p) => (
                                        <SelectItem key={p.id} value={p.id.toString()}>
                                            {p.name}
                                        </SelectItem>
                                    ))}
                            </SelectContent>
                        </Select>
                        {errors.parent_id && (
                            <p className="text-sm text-red-600">{errors.parent_id}</p>
                        )}
                    </div>

                    {/* Nombre */}
                    <div className="space-y-1.5">
                        <Label htmlFor="name">
                            Nombre <span className="text-red-500">*</span>
                        </Label>
                        <Input
                            id="name"
                            value={data.name}
                            onChange={(e) => setData('name', e.target.value)}
                            placeholder="Ej: Antibióticos"
                            autoFocus
                        />
                        {errors.name && (
                            <p className="text-sm text-red-600">{errors.name}</p>
                        )}
                    </div>

                    {/* Descripción */}
                    <div className="space-y-1.5">
                        <Label htmlFor="description">Descripción</Label>
                        <Textarea
                            id="description"
                            value={data.description}
                            onChange={(e) => setData('description', e.target.value)}
                            placeholder="Descripción opcional..."
                            rows={3}
                        />
                    </div>

                    {/* Activa */}
                    <div className="flex items-center justify-between rounded-lg border p-3 bg-gray-50">
                        <div>
                            <p className="text-sm font-medium text-gray-900">Categoría activa</p>
                            <p className="text-xs text-gray-500">
                                Las categorías inactivas no aparecen al crear productos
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
                            {processing ? 'Guardando...' : isEditing ? 'Actualizar' : 'Crear categoría'}
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    )
}