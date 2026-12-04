import { useForm } from '@inertiajs/react'
import { Eye, EyeOff, KeyRound, Pencil } from 'lucide-react'
import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { roleLabel } from '@/hooks/use-can'
import type { User as UserType } from '@/types'

interface Props {
    users: UserType[]
    onEdit: (user: UserType) => void
}

function initials(name: string) {
    return name.split(' ').filter(Boolean).map((n) => n[0]).slice(0, 2).join('').toUpperCase()
}

function accessStatus(u: UserType): { label: string; className: string } {
    if (u.is_active === false) {
        return { label: 'Desactivado', className: 'bg-slate-100 text-slate-600' }
    }

    if (u.access_expires_at) {
        const until = new Date(String(u.access_expires_at).slice(0, 10) + 'T23:59:59')

        if (until.getTime() < Date.now()) {
            return { label: 'Acceso vencido', className: 'bg-rose-50 text-rose-700' }
        }

        return { label: `Activo hasta ${until.toLocaleDateString('es-PE')}`, className: 'bg-amber-50 text-amber-700' }
    }

    return { label: 'Activo', className: 'bg-emerald-50 text-emerald-700' }
}

/** Ventana para que el administrador escriba la nueva contraseña del usuario */
function PasswordDialog({ user, onClose }: { user: UserType; onClose: () => void }) {
    const [show, setShow] = useState(false)
    const { data, setData, patch, processing, errors } = useForm({ password: '', password_confirmation: '' })

    function submit(e: React.FormEvent) {
        e.preventDefault()
        patch(`/users/${user.id}/password`, { onSuccess: onClose, preserveScroll: true })
    }

    return (
        <form onSubmit={submit} className="space-y-4" autoComplete="off">
            <p className="text-sm text-slate-600">
                Nueva contraseña para <strong>{user.name}</strong> (@{user.username}). Entrégasela por un medio seguro.
            </p>
            <div className="space-y-1.5">
                <Label htmlFor="new-password">Nueva contraseña</Label>
                <div className="relative">
                    <Input
                        id="new-password"
                        type={show ? 'text' : 'password'}
                        value={data.password}
                        onChange={(e) => setData('password', e.target.value)}
                        placeholder="Mínimo 8 caracteres, letras y números"
                        autoComplete="new-password"
                        className="pr-10"
                        autoFocus
                    />
                    <button type="button" onClick={() => setShow((v) => !v)} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600">
                        {show ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                    </button>
                </div>
                {errors.password && <p className="text-sm text-red-600">{errors.password}</p>}
            </div>
            <div className="space-y-1.5">
                <Label htmlFor="new-password-confirm">Repite la contraseña</Label>
                <Input
                    id="new-password-confirm"
                    type={show ? 'text' : 'password'}
                    value={data.password_confirmation}
                    onChange={(e) => setData('password_confirmation', e.target.value)}
                    autoComplete="new-password"
                />
            </div>
            <DialogFooter>
                <Button type="button" variant="outline" onClick={onClose}>Cancelar</Button>
                <Button type="submit" disabled={processing}>{processing ? 'Guardando...' : 'Guardar contraseña'}</Button>
            </DialogFooter>
        </form>
    )
}

export function UsersTable({ users, onEdit }: Props) {
    const [passwordFor, setPasswordFor] = useState<UserType | null>(null)

    if (users.length === 0) {
        return (
            <div className="rounded-lg border border-[#004f7d]/10 bg-white py-16 text-center text-sm text-slate-500">
                No hay usuarios registrados.
            </div>
        )
    }

    return (
        <>
            <div className="overflow-x-auto rounded-lg border border-[#004f7d]/10 bg-white">
                <table className="w-full text-left text-sm">
                    <thead className="bg-[#f1f6fa] text-[11px] uppercase tracking-wide text-[#35546d]">
                        <tr>
                            <th className="px-4 py-2.5">Usuario</th>
                            <th className="px-4 py-2.5">Perfil</th>
                            <th className="px-4 py-2.5">Acceso</th>
                            <th className="px-4 py-2.5">Alta</th>
                            <th className="px-4 py-2.5 text-right">Acciones</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                        {users.map((u) => {
                            const status = accessStatus(u)

                            return (
                                <tr key={u.id} className="hover:bg-[#7cc242]/10">
                                    <td className="px-4 py-2.5">
                                        <div className="flex items-center gap-3">
                                            <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-[#004f7d]/10 text-xs font-semibold text-[#004f7d]">
                                                {initials(u.name)}
                                            </span>
                                            <div className="min-w-0">
                                                <p className="font-semibold text-slate-900">{u.name}</p>
                                                <p className="text-[13px] text-slate-500">@{u.username}{u.email ? ` · ${u.email}` : ''}</p>
                                            </div>
                                        </div>
                                    </td>
                                    <td className="px-4 py-2.5 text-slate-700">{roleLabel(u.role)}</td>
                                    <td className="px-4 py-2.5">
                                        <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${status.className}`}>{status.label}</span>
                                    </td>
                                    <td className="px-4 py-2.5 text-[13px] text-slate-600">
                                        {u.created_at ? new Date(u.created_at).toLocaleDateString('es-PE') : '—'}
                                    </td>
                                    <td className="px-4 py-2.5">
                                        <div className="flex justify-end gap-1.5">
                                            <Button variant="outline" size="sm" className="h-8 px-2.5 text-xs" onClick={() => onEdit(u)}>
                                                <Pencil className="mr-1 size-3.5" /> Editar
                                            </Button>
                                            <Button variant="outline" size="sm" className="h-8 px-2.5 text-xs" onClick={() => setPasswordFor(u)}>
                                                <KeyRound className="mr-1 size-3.5" /> Contraseña
                                            </Button>
                                        </div>
                                    </td>
                                </tr>
                            )
                        })}
                    </tbody>
                </table>
            </div>

            <Dialog open={!!passwordFor} onOpenChange={(open) => !open && setPasswordFor(null)}>
                <DialogContent className="sm:max-w-md">
                    <DialogHeader><DialogTitle>Asignar contraseña</DialogTitle></DialogHeader>
                    {passwordFor && <PasswordDialog user={passwordFor} onClose={() => setPasswordFor(null)} />}
                </DialogContent>
            </Dialog>
        </>
    )
}
