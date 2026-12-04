import { useForm } from '@inertiajs/react'
import { Eye, EyeOff } from 'lucide-react'
import { useState } from 'react'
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
import { roleLabel } from '@/hooks/use-can'
import type { User } from '@/types'

interface Props {
    open: boolean
    onOpenChange: (open: boolean) => void
    user: User | null
    roles: { id: number; name: string }[]
}


function ModalContent({
    onOpenChange,
    user,
    roles,
}: Omit<Props, 'open'>) {
    const isEditing = !!user
    const [showPassword, setShowPassword] = useState(false)

    const { data, setData, post, put, processing, errors } = useForm({
        name: user?.name ?? '',
        username: user?.username ?? '',
        email: user?.email ?? '',
        password: '',
        role: user?.role ?? '',
        is_active: user?.is_active ?? true,
    })

    function handleSubmit(e: React.FormEvent) {
        e.preventDefault()

        if (isEditing) {
            put(`/users/${user!.id}`, { onSuccess: () => onOpenChange(false) })
        } else {
            post('/users', { onSuccess: () => onOpenChange(false) })
        }
    }

    return (
        <form onSubmit={handleSubmit} className="space-y-4" autoComplete="off" data-form-type="other">
            {/* Nombre */}
            <div className="space-y-1.5">
                <Label htmlFor="user-name">
                    Nombre <span className="text-red-500">*</span>
                </Label>
                <Input
                    id="user-name"
                    value={data.name}
                    onChange={(e) => setData('name', e.target.value)}
                    placeholder="Nombre completo"
                    autoComplete="off"
                    autoFocus
                />
                {errors.name && <p className="text-sm text-red-600">{errors.name}</p>}
            </div>

            {/* Usuario (para iniciar sesión) */}
            <div className="space-y-1.5">
                <Label htmlFor="user-username">
                    Usuario <span className="text-red-500">*</span>
                </Label>
                <Input
                    id="user-username"
                    name="lf-login-name"
                    data-lpignore="true"
                    data-1p-ignore
                    data-form-type="other"
                    value={data.username}
                    onChange={(e) => setData('username', e.target.value.toLowerCase().replace(/\s+/g, ''))}
                    placeholder="ej. jperez o fyañez"
                    autoComplete="off"
                    autoCapitalize="none"
                    spellCheck={false}
                />
                <p className="text-xs text-gray-400">Con este usuario inicia sesión. Sin espacios; puede llevar ñ.</p>
                {errors.username && <p className="text-sm text-red-600">{errors.username}</p>}
            </div>

            {/* Contraseña */}
            <div className="space-y-1.5">
                <Label htmlFor="user-password">
                    Contraseña{' '}
                    {!isEditing && <span className="text-red-500">*</span>}
                    {isEditing && (
                        <span className="text-gray-400 font-normal text-xs ml-1">
                            (dejar vacío para no cambiar)
                        </span>
                    )}
                </Label>
                <div className="relative">
                    <Input
                        id="user-password"
                        type={showPassword ? 'text' : 'password'}
                        value={data.password}
                        onChange={(e) => setData('password', e.target.value)}
                        placeholder={isEditing ? '••••••••' : 'Mínimo 8 caracteres'}
                        autoComplete="new-password"
                        className="pr-10"
                    />
                    <button
                        type="button"
                        onClick={() => setShowPassword((prev) => !prev)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                    >
                        {showPassword
                            ? <EyeOff className="h-4 w-4" />
                            : <Eye className="h-4 w-4" />
                        }
                    </button>
                </div>
                {errors.password && <p className="text-sm text-red-600">{errors.password}</p>}
            </div>

            {/* Rol */}
            <div className="space-y-1.5">
                <Label>
                    Perfil <span className="text-red-500">*</span>
                </Label>
                <Select
                    value={data.role}
                    onValueChange={(v) => setData('role', v)}
                    disabled={user?.role === 'super_admin'}
                >
                    <SelectTrigger>
                        <SelectValue placeholder="Seleccionar perfil" />
                    </SelectTrigger>
                    <SelectContent>
                        {roles.map((r) => (
                            <SelectItem key={r.id} value={r.name}>
                                {roleLabel(r.name)}
                            </SelectItem>
                        ))}
                    </SelectContent>
                </Select>
                {user?.role === 'super_admin' && (
                    <p className="text-xs text-gray-500">El perfil del super admin no se puede cambiar.</p>
                )}
                {errors.role && <p className="text-sm text-red-600">{errors.role}</p>}
            </div>

            {/* Acceso: el super admin siempre está activo */}
            {data.role !== 'super_admin' && (
                <div className="flex items-center justify-between rounded-lg border px-3 py-2.5">
                    <div>
                        <p className="text-sm font-medium">Usuario activo</p>
                        <p className="text-xs text-gray-500">Si lo apagas, no podrá entrar al sistema</p>
                    </div>
                    <Switch checked={data.is_active} onCheckedChange={(v) => setData('is_active', v)} />
                </div>
            )}

            <DialogFooter>
                <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
                    Cancelar
                </Button>
                <Button type="submit" disabled={processing}>
                    {processing ? 'Guardando...' : isEditing ? 'Actualizar' : 'Crear usuario'}
                </Button>
            </DialogFooter>
        </form>
    )
}

export function UserFormModal({ open, onOpenChange, user, roles }: Props) {
    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="sm:max-w-md">
                <DialogHeader>
                    <DialogTitle>
                        {user ? 'Editar usuario' : 'Nuevo usuario'}
                    </DialogTitle>
                </DialogHeader>
                {/* Mismo patrón que ProductSearchModal:
                    al montar/desmontar ModalContent con {open && ...}
                    el estado se resetea automáticamente sin useEffect */}
                {open && (
                    <ModalContent
                        onOpenChange={onOpenChange}
                        user={user}
                        roles={roles}
                    />
                )}
            </DialogContent>
        </Dialog>
    )
}
