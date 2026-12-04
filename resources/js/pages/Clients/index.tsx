import { Head, router, useForm } from '@inertiajs/react'
import { Edit3, Plus, Search, Trash2 } from 'lucide-react'
import { FormEvent, useMemo, useState } from 'react'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import type { Client, PageProps } from '@/types'

interface Props extends PageProps {
    clients: Client[]
}

/** Dirección en minúsculas con mayúscula inicial: se lee mejor que todo en mayúsculas */
function pretty(text: string) {
    return text.toLowerCase().replace(/(^|[\s(\-/])(\p{L})/gu, (_m: string, sep: string, ch: string) => sep + ch.toUpperCase())
}

function normalize(text: string) {
    return text.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
}

export default function ClientsIndex({ clients }: Props) {
    const [search, setSearch] = useState('')
    const [city, setCity] = useState<string>('')
    const [open, setOpen] = useState(false)
    const [editing, setEditing] = useState<Client | null>(null)

    const form = useForm({
        name: '',
        document: '',
        phone: '',
        email: '',
        address: '',
        province: '',
        is_active: true,
    })

    // Ciudades/provincias con su cantidad de clientes
    const cities = useMemo(() => {
        const count = new Map<string, number>()
        clients.forEach((c) => {
            const key = c.province?.trim() || 'Sin ciudad'
            count.set(key, (count.get(key) ?? 0) + 1)
        })

        return [...count.entries()].sort((a, b) => b[1] - a[1])
    }, [clients])

    // Filtro instantáneo sobre la lista completa
    const visible = useMemo(() => {
        const q = normalize(search.trim())

        return clients.filter((c) => {
            if (city && (c.province?.trim() || 'Sin ciudad') !== city) {
                return false
            }

            return !q || normalize(`${c.name} ${c.document ?? ''} ${c.province ?? ''} ${c.address ?? ''}`).includes(q)
        })
    }, [clients, search, city])

    function showForm(client: Client | null = null) {
        setEditing(client)
        form.clearErrors()
        form.setData(client ? {
            name: client.name,
            document: client.document ?? '',
            phone: client.phone ?? '',
            email: client.email ?? '',
            address: client.address ?? '',
            province: client.province ?? '',
            is_active: client.is_active,
        } : {
            name: '', document: '', phone: '', email: '', address: '', province: '', is_active: true,
        })
        setOpen(true)
    }

    function submit(event: FormEvent) {
        event.preventDefault()
        const options = { onSuccess: () => setOpen(false) }

        if (editing) {
            form.put(`/clients/${editing.id}`, options)
        } else {
            form.post('/clients', options)
        }
    }

    function remove(client: Client) {
        if (window.confirm(`¿Eliminar al cliente ${client.name}?`)) {
            router.delete(`/clients/${client.id}`)
        }
    }

    return (
        <>
            <Head title="Clientes" />
            <div className="lafaryat-page">
                <div className="lafaryat-page-header">
                    <div>
                        <h1>Clientes</h1>
                        <p>Hospitales, clínicas, boticas y farmacias atendidos por la distribuidora</p>
                    </div>
                    <div className="flex w-full flex-col gap-2 sm:flex-row md:w-auto">
                        <div className="relative w-full sm:w-80">
                            <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
                            <Input value={search} onChange={(event) => setSearch(event.target.value)} className="h-9 bg-white pl-9" placeholder="Buscar por nombre, RUC, provincia o dirección..." />
                        </div>
                        <Button onClick={() => showForm()} className="h-9 text-xs font-semibold">
                            <Plus className="mr-1 size-4" /> Nuevo cliente
                        </Button>
                    </div>
                </div>

                {/* Filtro por ciudad */}
                <div className="flex flex-wrap items-center gap-1.5">
                    <span className="mr-1 text-xs font-semibold text-slate-500">Ciudad:</span>
                    {[['', clients.length] as [string, number], ...cities].map(([name, total]) => {
                        const active = city === name

                        return (
                            <button
                                key={name || 'todas'}
                                type="button"
                                onClick={() => setCity(name)}
                                className={`rounded-full border px-3 py-1 text-xs font-medium transition-colors ${active
                                    ? 'border-[#004f7d] bg-[#004f7d] text-white'
                                    : 'border-[#004f7d]/15 bg-white text-slate-700 hover:border-[#004f7d]/40 dark:bg-[#13222f] dark:text-slate-200'}`}
                            >
                                {name ? pretty(name) : 'Todas'} <span className={active ? 'text-white/70' : 'text-slate-400'}>{total}</span>
                            </button>
                        )
                    })}
                    <span className="ml-auto text-xs text-slate-500">{visible.length} de {clients.length} clientes</span>
                </div>

                {/* Lista completa con cabecera fija al desplazarse */}
                <div className="max-h-[calc(100svh-14rem)] overflow-auto rounded-lg border border-[#004f7d]/10 bg-white dark:border-[#24384a] dark:bg-[#13222f]">
                    <table className="w-full text-left text-sm">
                        <thead className="sticky top-0 z-10 bg-[#f1f6fa] text-[11px] uppercase tracking-wide text-[#35546d] shadow-[0_1px_0_rgb(0_79_125/0.12)] dark:bg-[#172a3a] dark:text-[#93a6b8]">
                            <tr>
                                <th className="px-4 py-2.5">Cliente</th>
                                <th className="px-4 py-2.5">RUC / DNI</th>
                                <th className="px-4 py-2.5">Ciudad</th>
                                <th className="px-4 py-2.5">Teléfono / correo</th>
                                <th className="px-4 py-2.5">Estado</th>
                                <th className="px-4 py-2.5 text-right">Acciones</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 dark:divide-white/5">
                            {visible.map((client) => (
                                <tr key={client.id} className="odd:bg-white even:bg-slate-50/60 hover:bg-[#7cc242]/10 dark:odd:bg-transparent dark:even:bg-white/[0.02]">
                                    <td className="px-4 py-2.5">
                                        <p className="text-base font-semibold leading-snug text-[#003a5c] dark:text-slate-100">{client.name}</p>
                                        <p className="mt-0.5 text-xs text-slate-500">{client.address ? pretty(client.address) : 'Sin dirección registrada'}</p>
                                    </td>
                                    <td className="whitespace-nowrap px-4 py-2 font-mono text-[13px] text-slate-700">{client.document || '—'}</td>
                                    <td className="px-4 py-2">{client.province ? <span className="rounded bg-[#004f7d]/8 px-2 py-0.5 text-xs font-medium text-[#004f7d] dark:bg-white/10 dark:text-sky-200">{pretty(client.province)}</span> : '—'}</td>
                                    <td className="px-4 py-2 text-[13px] text-slate-600">{client.phone || client.email || '—'}</td>
                                    <td className="px-4 py-2"><span className={client.is_active ? 'rounded-full bg-emerald-50 px-2 py-0.5 text-xs font-semibold text-emerald-700' : 'rounded-full bg-amber-50 px-2 py-0.5 text-xs font-semibold text-amber-700'}>{client.is_active ? 'Activo' : 'Inactivo'}</span></td>
                                    <td className="px-4 py-2">
                                        <div className="flex justify-end gap-1">
                                            <Button variant="outline" size="sm" className="h-7 px-2.5 text-xs" onClick={() => showForm(client)}><Edit3 className="mr-1 size-3.5" /> Editar</Button>
                                            <Button variant="ghost" size="icon" onClick={() => remove(client)} className="size-7 text-rose-500" title="Eliminar cliente"><Trash2 className="size-3.5" /></Button>
                                        </div>
                                    </td>
                                </tr>
                            ))}
                            {visible.length === 0 && <tr><td colSpan={6} className="px-4 py-12 text-center text-sm text-slate-400">No se encontraron clientes.</td></tr>}
                        </tbody>
                    </table>
                </div>
            </div>

            <Dialog open={open} onOpenChange={setOpen}>
                <DialogContent className="sm:max-w-xl">
                    <DialogHeader><DialogTitle>{editing ? 'Editar cliente' : 'Nuevo cliente'}</DialogTitle></DialogHeader>
                    <form onSubmit={submit} className="space-y-4">
                        <div className="space-y-1.5"><Label>Nombre *</Label><Input value={form.data.name} onChange={(e) => form.setData('name', e.target.value)} />{form.errors.name && <p className="text-xs text-red-600">{form.errors.name}</p>}</div>
                        <div className="grid grid-cols-2 gap-3">
                            <div className="space-y-1.5"><Label>RUC o DNI</Label><Input value={form.data.document} onChange={(e) => form.setData('document', e.target.value)} />{form.errors.document && <p className="text-xs text-red-600">{form.errors.document}</p>}</div>
                            <div className="space-y-1.5"><Label>Ciudad / provincia</Label><Input value={form.data.province} onChange={(e) => form.setData('province', e.target.value)} /></div>
                            <div className="space-y-1.5"><Label>Teléfono</Label><Input value={form.data.phone} onChange={(e) => form.setData('phone', e.target.value)} /></div>
                            <div className="space-y-1.5"><Label>Correo</Label><Input type="email" value={form.data.email} onChange={(e) => form.setData('email', e.target.value)} />{form.errors.email && <p className="text-xs text-red-600">{form.errors.email}</p>}</div>
                        </div>
                        <div className="space-y-1.5"><Label>Dirección</Label><Input value={form.data.address} onChange={(e) => form.setData('address', e.target.value)} /></div>
                        <div className="flex items-center justify-between rounded-lg border bg-slate-50 p-3"><div><p className="text-sm font-medium">Cliente activo</p><p className="text-xs text-slate-500">Disponible para futuras operaciones</p></div><Switch checked={form.data.is_active} onCheckedChange={(value) => form.setData('is_active', value)} /></div>
                        <DialogFooter><Button type="button" variant="outline" onClick={() => setOpen(false)}>Cancelar</Button><Button type="submit" disabled={form.processing}>{form.processing ? 'Guardando...' : 'Guardar'}</Button></DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>
        </>
    )
}
