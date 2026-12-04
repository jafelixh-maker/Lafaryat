import { Head, router, useForm } from '@inertiajs/react'
import { ChevronLeft, ChevronRight, Plus, Trash2 } from 'lucide-react'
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

const COLUMNS: { value: Level; title: string; hint: string; tone: string }[] = [
    { value: 'none', title: 'Sin acceso', hint: 'No aparece en el menú', tone: 'border-slate-300 bg-slate-50 dark:bg-white/5' },
    { value: 'view', title: 'Solo ver', hint: 'Puede consultar', tone: 'border-[#004f7d]/30 bg-[#004f7d]/5' },
    { value: 'full', title: 'Completo', hint: 'Registrar, editar y anular', tone: 'border-[#4f9a1f]/40 bg-[#7cc242]/10' },
]

const ORDER: Level[] = ['none', 'view', 'full']

/** Editor de un perfil: se pasan los módulos de un cuadro a otro */
function RoleEditor({ role, modules }: { role: RoleRow; modules: Props['modules'] }) {
    const { data, setData, put, processing, recentlySuccessful, isDirty } = useForm({
        modules: role.modules,
        idle_minutes: role.idle_minutes?.toString() ?? '',
        password_days: role.password_days?.toString() ?? '',
    })
    const [selected, setSelected] = useState<string[]>([])
    const [dragging, setDragging] = useState<string | null>(null)

    function move(keys: string[], to: Level) {
        if (role.locked || keys.length === 0) {
            return
        }

        const next = { ...data.modules }
        keys.forEach((k) => (next[k] = to))
        setData('modules', next)
        setSelected([])
    }

    /** Pasa los módulos marcados de un cuadro al de al lado */
    function shift(from: Level, dir: 1 | -1) {
        const to = ORDER[ORDER.indexOf(from) + dir]
        const keys = selected.filter((k) => data.modules[k] === from)

        if (to) {
            move(keys, to)
        }
    }

    function toggle(key: string) {
        setSelected((s) => (s.includes(key) ? s.filter((k) => k !== key) : [...s, key]))
    }

    function save(e: React.FormEvent) {
        e.preventDefault()
        put(`/roles/${role.id}`, { preserveScroll: true })
    }

    return (
        <form onSubmit={save} className="space-y-4">
            <p className="text-xs text-slate-500">
                {role.locked
                    ? 'El super admin siempre tiene acceso completo a todo.'
                    : 'Marca uno o varios módulos y pásalos con las flechas, o arrástralos al cuadro que quieras.'}
            </p>

            <div className="grid items-stretch gap-2 md:grid-cols-[1fr_auto_1fr_auto_1fr]">
                {COLUMNS.map((col, i) => {
                    const items = modules.filter((m) => data.modules[m.key] === col.value)
                    const marked = selected.filter((k) => data.modules[k] === col.value).length

                    return (
                        <div key={col.value} className="contents">
                            <div
                                onDragOver={(e) => e.preventDefault()}
                                onDrop={() => dragging && move([dragging], col.value)}
                                className={`flex min-h-[320px] flex-col rounded-lg border-2 border-dashed ${col.tone}`}
                            >
                                <div className="flex items-baseline justify-between border-b border-black/5 px-3 py-2 dark:border-white/10">
                                    <div>
                                        <p className="text-sm font-semibold text-[#003a5c] dark:text-slate-100">{col.title}</p>
                                        <p className="text-[11px] text-slate-500">{col.hint}</p>
                                    </div>
                                    <span className="text-xs font-semibold text-slate-500">{items.length}</span>
                                </div>
                                <div className="flex flex-1 flex-col gap-1.5 p-2">
                                    {items.length === 0 && (
                                        <p className="m-auto text-xs text-slate-400">Sin módulos</p>
                                    )}
                                    {items.map((m) => {
                                        const isSel = selected.includes(m.key)

                                        return (
                                            <button
                                                key={m.key}
                                                type="button"
                                                draggable={!role.locked}
                                                disabled={role.locked}
                                                onDragStart={() => setDragging(m.key)}
                                                onDragEnd={() => setDragging(null)}
                                                onClick={() => toggle(m.key)}
                                                onDoubleClick={() => move([m.key], ORDER[(ORDER.indexOf(col.value) + 1) % 3])}
                                                className={`rounded-md border px-3 py-2 text-left text-sm font-medium transition-colors disabled:cursor-default ${isSel
                                                    ? 'border-[#004f7d] bg-[#004f7d] text-white'
                                                    : 'border-slate-200 bg-white text-slate-800 hover:border-[#004f7d]/40 dark:border-white/10 dark:bg-[#13222f] dark:text-slate-100'}`}
                                            >
                                                {m.label}
                                            </button>
                                        )
                                    })}
                                </div>
                                {marked > 0 && (
                                    <p className="px-3 pb-2 text-[11px] text-[#004f7d] dark:text-sky-300">{marked} marcado(s)</p>
                                )}
                            </div>

                            {i < COLUMNS.length - 1 && (
                                <div className="flex items-center justify-center gap-1.5 md:flex-col">
                                    <Button
                                        type="button" variant="outline" size="icon" className="size-8"
                                        title={`Pasar a "${COLUMNS[i + 1].title}"`}
                                        disabled={role.locked || !selected.some((k) => data.modules[k] === col.value)}
                                        onClick={() => shift(col.value, 1)}
                                    >
                                        <ChevronRight className="size-4" />
                                    </Button>
                                    <Button
                                        type="button" variant="outline" size="icon" className="size-8"
                                        title={`Pasar a "${col.title}"`}
                                        disabled={role.locked || !selected.some((k) => data.modules[k] === COLUMNS[i + 1].value)}
                                        onClick={() => shift(COLUMNS[i + 1].value, -1)}
                                    >
                                        <ChevronLeft className="size-4" />
                                    </Button>
                                </div>
                            )}
                        </div>
                    )
                })}
            </div>

            <div className="flex flex-wrap items-end gap-4 rounded-lg border border-[#004f7d]/10 bg-white p-3 dark:bg-[#13222f]">
                <div className="space-y-1">
                    <Label htmlFor="idle" className="text-xs">Cerrar sesión tras inactividad (minutos)</Label>
                    <Input id="idle" type="number" min={1} max={1440} placeholder="Sin límite" className="h-9 w-48" value={data.idle_minutes} onChange={(e) => setData('idle_minutes', e.target.value)} />
                </div>
                <div className="space-y-1">
                    <Label htmlFor="pwd" className="text-xs">Cambiar contraseña cada (días)</Label>
                    <Input id="pwd" type="number" min={1} max={3650} placeholder="Sin límite" className="h-9 w-48" value={data.password_days} onChange={(e) => setData('password_days', e.target.value)} />
                </div>
                <p className="flex-1 text-xs text-slate-500">Déjalo vacío para no poner límite.</p>
                <div className="flex items-center gap-3">
                    {recentlySuccessful && <span className="text-xs text-emerald-700">Guardado</span>}
                    <Button type="submit" disabled={processing || !isDirty} className="h-9 text-xs font-semibold">
                        {processing ? 'Guardando...' : 'Guardar cambios'}
                    </Button>
                </div>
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
                        <p>Elige un perfil y pasa sus módulos al nivel de acceso que corresponda.</p>
                    </div>
                    <form onSubmit={addRole} className="flex items-start gap-2">
                        <div>
                            <Input value={create.data.name} onChange={(e) => create.setData('name', e.target.value)} placeholder="Nombre del nuevo perfil" className="h-9 w-56" />
                            {create.errors.name && <p className="mt-1 text-xs text-red-600">{create.errors.name}</p>}
                        </div>
                        <Button type="submit" className="h-9 gap-1.5 text-xs font-semibold" disabled={create.processing}>
                            <Plus className="size-4" /> Crear perfil
                        </Button>
                    </form>
                </div>

                {/* Perfiles */}
                <div className="flex flex-wrap gap-2">
                    {roles.map((r) => {
                        const active = r.id === selected?.id
                        const canDelete = !r.locked && r.users_count === 0

                        return (
                            <div
                                key={r.id}
                                className={`flex items-center rounded-lg border transition-colors ${active
                                    ? 'border-[#004f7d] bg-[#004f7d] text-white'
                                    : 'border-[#004f7d]/15 bg-white text-slate-800 hover:border-[#004f7d]/40 dark:bg-[#13222f] dark:text-slate-100'}`}
                            >
                                <button type="button" onClick={() => setSelectedId(r.id)} className="px-4 py-2 text-left">
                                    <span className="block text-sm font-semibold">{roleLabel(r.name)}</span>
                                    <span className={`block text-[11px] ${active ? 'text-white/75' : 'text-slate-500'}`}>
                                        {r.users_count} usuario(s){r.locked ? ' · no se puede eliminar' : ''}
                                    </span>
                                </button>
                                {!r.locked && (
                                    <button
                                        type="button"
                                        disabled={!canDelete}
                                        onClick={() => removeRole(r)}
                                        title={canDelete ? 'Eliminar perfil' : 'Tiene usuarios: no se puede eliminar'}
                                        className={`mr-2 rounded p-1.5 disabled:cursor-not-allowed disabled:opacity-30 ${active ? 'hover:bg-white/15' : 'text-rose-600 hover:bg-rose-50'}`}
                                    >
                                        <Trash2 className="size-3.5" />
                                    </button>
                                )}
                            </div>
                        )
                    })}
                </div>

                {selected && (
                    <div className="rounded-lg border border-[#004f7d]/10 bg-white p-4 dark:bg-[#13222f]">
                        <h2 className="mb-1 text-base font-semibold text-[#003a5c] dark:text-slate-100">Accesos de “{roleLabel(selected.name)}”</h2>
                        <RoleEditor key={selected.id + JSON.stringify(selected.modules)} role={selected} modules={modules} />
                    </div>
                )}
            </div>
        </>
    )
}
