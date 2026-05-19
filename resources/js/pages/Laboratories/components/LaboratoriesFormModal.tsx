import { useForm } from '@inertiajs/react'
import { useEffect } from 'react'
import { Button } from '@/components/ui/button'
import {
    Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import type { Laboratory } from '@/types'

interface Props {
    open: boolean
    onOpenChange: (open: boolean) => void
    laboratory: Laboratory | null
}

export function LaboratoryFormModal({ open, onOpenChange, laboratory }: Props) {
    const isEditing = !!laboratory

    const { data, setData, post, put, processing, errors, reset, clearErrors } = useForm({
        name: '',
        ruc: '',
        address: '',
        phone: '',
        email: '',
        contact_name: '',
        is_active: true,
    })

    useEffect(() => {
        if (laboratory) {
            setData({
                name: laboratory.name,
                ruc: laboratory.ruc ?? '',
                address: laboratory.address ?? '',
                phone: laboratory.phone ?? '',
                email: laboratory.email ?? '',
                contact_name: laboratory.contact_name ?? '',
                is_active: laboratory.is_active,
            })
        } else {
            reset()
        }

        clearErrors()
    }, [laboratory, open, clearErrors, reset, setData],)

    function handleSubmit(e: React.FormEvent) {
        e.preventDefault()

        if (isEditing) {
            put(`/laboratories/${laboratory!.id}`, { onSuccess: () => onOpenChange(false) })
        } else {
            post('/laboratories', { onSuccess: () => onOpenChange(false) })
        }
    }

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="sm:max-w-lg">
                <DialogHeader>
                    <DialogTitle>
                        {isEditing ? 'Editar laboratorio' : 'Nuevo laboratorio / proveedor'}
                    </DialogTitle>
                </DialogHeader>

                <form onSubmit={handleSubmit} className="space-y-4">
                    {/* Nombre */}
                    <div className="space-y-1.5">
                        <Label htmlFor="lab-name">
                            Nombre <span className="text-red-500">*</span>
                        </Label>
                        <Input
                            id="lab-name"
                            value={data.name}
                            onChange={(e) => setData('name', e.target.value)}
                            placeholder="Ej: Laboratorio Bayer S.A."
                            autoFocus
                        />
                        {errors.name && <p className="text-sm text-red-600">{errors.name}</p>}
                    </div>

                    {/* RUC */}
                    <div className="space-y-1.5">
                        <Label htmlFor="lab-ruc">RUC</Label>
                        <Input
                            id="lab-ruc"
                            value={data.ruc}
                            onChange={(e) => setData('ruc', e.target.value)}
                            placeholder="20123456789"
                            maxLength={11}
                        />
                        {errors.ruc && <p className="text-sm text-red-600">{errors.ruc}</p>}
                    </div>

                    {/* Teléfono y Email */}
                    <div className="grid grid-cols-2 gap-3">
                        <div className="space-y-1.5">
                            <Label htmlFor="lab-phone">Teléfono</Label>
                            <Input
                                id="lab-phone"
                                value={data.phone}
                                onChange={(e) => setData('phone', e.target.value)}
                                placeholder="01-234-5678"
                            />
                            {errors.phone && <p className="text-sm text-red-600">{errors.phone}</p>}
                        </div>
                        <div className="space-y-1.5">
                            <Label htmlFor="lab-email">Email</Label>
                            <Input
                                id="lab-email"
                                type="email"
                                value={data.email}
                                onChange={(e) => setData('email', e.target.value)}
                                placeholder="contacto@lab.com"
                            />
                            {errors.email && <p className="text-sm text-red-600">{errors.email}</p>}
                        </div>
                    </div>

                    {/* Persona de contacto */}
                    <div className="space-y-1.5">
                        <Label htmlFor="lab-contact">Persona de contacto</Label>
                        <Input
                            id="lab-contact"
                            value={data.contact_name}
                            onChange={(e) => setData('contact_name', e.target.value)}
                            placeholder="Nombre del representante"
                        />
                    </div>

                    {/* Dirección */}
                    <div className="space-y-1.5">
                        <Label htmlFor="lab-address">Dirección</Label>
                        <Input
                            id="lab-address"
                            value={data.address}
                            onChange={(e) => setData('address', e.target.value)}
                            placeholder="Av. Industrial 123, Lima"
                        />
                    </div>

                    {/* Activo */}
                    <div className="flex items-center justify-between rounded-lg border p-3 bg-gray-50">
                        <div>
                            <p className="text-sm font-medium text-gray-900">Laboratorio activo</p>
                            <p className="text-xs text-gray-500">
                                Los inactivos no aparecen al crear productos ni ingresos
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
                            {processing ? 'Guardando...' : isEditing ? 'Actualizar' : 'Crear laboratorio'}
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    )
}