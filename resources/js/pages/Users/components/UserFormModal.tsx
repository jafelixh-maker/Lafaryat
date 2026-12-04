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
        access_expires_at: user?.access_expires_at ? String(user.access_expires_at).slice(0, 10) : '',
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
        <form onSubmit={handleSubmit} className="space-y-4" autoComplete="off">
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
                    value={data.username}
                    onChange={(e) => setData('username', e.target.value.toLowerCase().replace(/\s+/g, ''))}
                    placeholder="ej. jperez"
                    autoComplete="off"
                    autoCapitalize="none"
                    spellCheck={false}
                />
                <p className="text-xs text-gray-400">Con este usuario inicia sesión. Sin espacios.</p>
                {errors.username && <p className="text-sm text-red-600">{errors.username}</p>}
            </div>

            {/* Email (opcional) */}
            <div className="space-y-1.5">
                <Label htmlFor="user-email">
                    Correo electrónico{' '}
                    <span className="text-gray-400 font-normal text-xs ml-1">(opcional)</span>
                </Label>
                <Input
                    id="user-email"
                    type="email"
                    value={data.email}
                    onChange={(e) => setData('email', e.target.value)}
                    placeholder="correo@ejemplo.com"
                    autoComplete="off"
                />
                {errors.email && <p className="text-sm text-red-600">{errors.email}</p>}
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
                {errors.role && <p className="text-sm text-red-600">{errors.role}</p>}
            </div>

            {/* Acceso: activo y fecha de vencimiento */}
            <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                    <Label htmlFor="user-expires">Acceso hasta <span className="text-xs font-normal text-gray-400">(opcional)</span></Label>
                    <Input
                        id="user-expires"
                        type="date"
                        value={data.access_expires_at}
                        onChange={(e) => setData('access_expires_at', e.target.value)}
                    />
                    {errors.access_expires_at && <p className="text-sm text-red-600">{errors.access_expires_at}</p>}
                </div>
                <div className="flex items-center justify-between rounded-lg border px-3">
                    <div>
                        <p className="text-sm font-medium">Usuario activo</p>
                        <p className="text-xs text-gray-500">Si lo apagas, no podrá entrar</p>
                    </div>
                    <Switch checked={data.is_active} onCheckedChange={(v) => setData('is_active', v)} />
                </div>
            </div>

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
