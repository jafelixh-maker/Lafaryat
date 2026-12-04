import { Head, router, useForm } from '@inertiajs/react'
import { Plus, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { roleLabel } from '@/hooks/use-can'
import type { PageProps } from '@/types'

type Level = 'none' | 'view' | 'full'

interface RoleRow {
    id: number
    name: string
    users_count: number
    locked: boolean
    deletable: boolean
    modules: Record<string, Level>
    idle_minutes: number | null
    password_days: number | null
}

interface Props extends PageProps {
    roles: RoleRow[]
    modules: { key: string; label: string }[]
}

const LEVELS: { value: Level; label: string }[] = [
    { value: 'none', label: 'Sin acceso' },
    { value: 'view', label: 'Solo ver' },
    { value: 'full', label: 'Completo' },
]

/** Editor de un perfil: módulos visibles y reglas de sesión */
function RoleEditor({ role, modules }: { role: RoleRow; modules: Props['modules'] }) {
    const { data, setData, put, processing, recentlySuccessful } = useForm({
        modules: role.modules,
        idle_minutes: role.idle_minutes?.toString() ?? '',
        password_days: role.password_days?.toString() ?? '',
    })

    function save(e: React.FormEvent) {
        e.preventDefault()
        put(`/roles/${role.id}`, { preserveScroll: true })
    }

    return (
        <form onSubmit={save} className="space-y-4">
            <div className="rounded-lg border border-[#004f7d]/10 bg-white">
                <div className="border-b border-[#004f7d]/10 px-4 py-3">
                    <h2 className="text-base font-semibold text-[#003a5c]">Módulos de “{roleLabel(role.name)}”</h2>
                    <p className="text-xs text-slate-500">
                        {role.locked
                            ? 'El super admin siempre tiene acceso a todo.'
                            : '“Solo ver” permite consultar; “Completo” también permite registrar, editar y anular.'}
                    </p>
                </div>
                <div className="divide-y divide-slate-100">
                    {modules.map((m) => (
                        <div key={m.key} className="flex items-center justify-between gap-4 px-4 py-2">
                            <span className="text-sm font-medium text-slate-800">{m.label}</span>
                            <div className="flex rounded-md border border-[#004f7d]/15 p-0.5">
                                {LEVELS.map((lvl) => {
                                    const active = data.modules[m.key] === lvl.value

                                    return (
                                        <button
                                            key={lvl.value}
                                            type="button"
                                            disabled={role.locked}
                                            onClick={() => setData('modules', { ...data.modules, [m.key]: lvl.value })}
                                            className={`rounded px-3 py-1 text-xs font-medium transition-colors disabled:cursor-not-allowed ${active
                                                ? lvl.value === 'none' ? 'bg-slate-600 text-white' : lvl.value === 'view' ? 'bg-[#004f7d] text-white' : 'bg-[#4f9a1f] text-white'
                                                : 'text-slate-600 hover:bg-slate-100'}`}
                                        >
                                            {lvl.label}
                                        </button>
                                    )
                                })}
                            </div>
                        </div>
                    ))}
                </div>
            </div>

            <div className="rounded-lg border border-[#004f7d]/10 bg-white p-4">
                <h2 className="text-base font-semibold text-[#003a5c]">Sesión y contraseña</h2>
                <p className="mb-3 text-xs text-slate-500">Déjalo vacío para no poner límite.</p>
                <div className="grid gap-4 sm:grid-cols-2">
                    <div className="space-y-1.5">
                        <Label htmlFor="idle">Cerrar sesión tras inactividad (minutos)</Label>
                        <Input id="idle" type="number" min={1} max={1440} placeholder="Ej. 30" value={data.idle_minutes} onChange={(e) => setData('idle_minutes', e.target.value)} />
                        <p className="text-xs text-slate-500">Si el usuario no usa el sistema ese tiempo, tendrá que volver a ingresar.</p>
                    </div>
                    <div className="space-y-1.5">
                        <Label htmlFor="pwd">La contraseña vence cada (días)</Label>
                        <Input id="pwd" type="number" min={1} max={3650} placeholder="Ej. 90" value={data.password_days} onChange={(e) => setData('password_days', e.target.value)} />
                        <p className="text-xs text-slate-500">Al vencer, el sistema le pedirá cambiarla antes de continuar.</p>
                    </div>
                </div>
            </div>

            <div className="flex items-center justify-end gap-3">
                {recentlySuccessful && <span className="text-xs text-emerald-700">Guardado</span>}
                <Button type="submit" disabled={processing} className="h-9 text-xs font-semibold">
                    {processing ? 'Guardando...' : 'Guardar perfil'}
                </Button>
            </div>
        </form>
    )
}

export default function RolesIndex({ roles, modules }: Props) {
    const [selectedId, setSelectedId] = useState<number>(roles.find((r) => !r.locked)?.id ?? roles[0]?.id)
    const selected = roles.find((r) => r.id === selectedId) ?? roles[0]
    const create = useForm({ name: '' })

    function addRole(e: React.FormEvent) {
        e.preventDefault()
        create.post('/roles', { preserveScroll: true, onSuccess: () => create.reset() })
    }

    function removeRole(role: RoleRow) {
        if (window.confirm(`¿Eliminar el perfil "${roleLabel(role.name)}"?`)) {
            router.delete(`/roles/${role.id}`, { preserveScroll: true })
        }
    }

    return (
        <>
            <Head title="Perfiles" />
            <div className="lafaryat-page">
                <div className="lafaryat-page-header">
                    <div>
                        <h1>Perfiles</h1>
                        <p>Elige qué módulos ve cada perfil y sus reglas de sesión y contraseña.</p>
                    </div>
                </div>

                <div className="grid items-start gap-4 lg:grid-cols-[280px_1fr]">
                    <div className="space-y-3">
                        <div className="overflow-hidden rounded-lg border border-[#004f7d]/10 bg-white">
                            {roles.map((r) => (
                                <div
                                    key={r.id}
                                    className={`flex items-center justify-between border-b border-slate-100 px-4 py-2.5 last:border-b-0 ${r.id === selected?.id ? 'bg-[#004f7d]/8 shadow-[inset_3px_0_0_#004f7d]' : 'hover:bg-slate-50'}`}
                                >
                                    <button type="button" className="flex-1 text-left" onClick={() => setSelectedId(r.id)}>
                                        <p className="text-sm font-semibold text-slate-900">{roleLabel(r.name)}</p>
                                        <p className="text-xs text-slate-500">{r.users_count} usuario(s)</p>
                                    </button>
                                    {r.deletable && (
                                        <Button variant="ghost" size="icon" className="size-7 text-rose-500" title="Eliminar perfil" onClick={() => removeRole(r)}>
                                            <Trash2 className="size-3.5" />
                                        </Button>
                                    )}
                                </div>
                            ))}
                        </div>

                        <form onSubmit={addRole} className="rounded-lg border border-[#004f7d]/10 bg-white p-3">
                            <Label htmlFor="new-role" className="text-xs">Nuevo perfil</Label>
                            <div className="mt-1.5 flex gap-2">
                                <Input id="new-role" value={create.data.name} onChange={(e) => create.setData('name', e.target.value)} placeholder="Ej. Vendedor" className="h-9" />
                                <Button type="submit" size="icon" className="size-9 shrink-0" disabled={create.processing} title="Crear perfil">
                                    <Plus className="size-4" />
                                </Button>
                            </div>
                            {create.errors.name && <p className="mt-1 text-xs text-red-600">{create.errors.name}</p>}
                        </form>
                    </div>

                    {selected && <RoleEditor key={selected.id + JSON.stringify(selected.modules)} role={selected} modules={modules} />}
                </div>
            </div>
        </>
    )
}
