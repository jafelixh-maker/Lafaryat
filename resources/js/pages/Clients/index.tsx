import { Head, router, useForm } from '@inertiajs/react'
import { Building2, Edit3, Plus, Search, Trash2, UsersRound } from 'lucide-react'
import { FormEvent, useEffect, useState } from 'react'
import { Pagination } from '@/components/Pagination'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import type { Client, PaginatedData, PageProps } from '@/types'

interface Props extends PageProps {
    clients: PaginatedData<Client>
    filters: { search?: string }
}

export default function ClientsIndex({ clients, filters }: Props) {
    const [search, setSearch] = useState(filters.search ?? '')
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

    useEffect(() => {
        const timer = window.setTimeout(() => {
            if (search !== (filters.search ?? '')) {
                router.get('/clients', search ? { search } : {}, { preserveState: true, replace: true })
            }
        }, 350)

        return () => window.clearTimeout(timer)
    }, [search])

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
                    <div className="flex items-center gap-4">
                        <span className="lafaryat-page-icon"><UsersRound className="size-6" /></span>
                        <div>
                            <h1 className="text-2xl font-bold tracking-tight">Clientes</h1>
                            <p className="mt-0.5 text-xs text-slate-400">Boticas y establecimientos atendidos por la droguería</p>
                        </div>
                    </div>
                    <Button onClick={() => showForm()} className="h-9 rounded-xl text-xs font-bold">
                        <Plus className="mr-1.5 size-4" /> Nuevo cliente
                    </Button>
                </div>

                <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm">
                    <div className="mb-5 flex items-center justify-between gap-4">
                        <div>
                            <h2 className="text-sm font-bold text-slate-800">Directorio comercial</h2>
                            <p className="text-[11px] text-slate-400">{clients.total} clientes registrados</p>
                        </div>
                        <div className="relative w-full max-w-sm">
                            <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
                            <Input value={search} onChange={(event) => setSearch(event.target.value)} className="pl-9" placeholder="Buscar cliente o provincia..." />
                        </div>
                    </div>

                    <div className="overflow-x-auto">
                        <table className="w-full text-left text-sm">
                            <thead className="border-y border-slate-100 bg-slate-50/70 text-[11px] uppercase tracking-wide text-slate-500">
                                <tr>
                                    <th className="px-4 py-3">Cliente</th>
                                    <th className="px-4 py-3">Provincia</th>
                                    <th className="px-4 py-3">Documento</th>
                                    <th className="px-4 py-3">Contacto</th>
                                    <th className="px-4 py-3">Estado</th>
                                    <th className="px-4 py-3 text-right">Acciones</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100">
                                {clients.data.map((client) => (
                                    <tr key={client.id} className="hover:bg-slate-50/60">
                                        <td className="px-4 py-3">
                                            <div className="flex items-center gap-2.5">
                                                <span className="rounded-lg bg-sky-50 p-2 text-[#004f7d]"><Building2 className="size-4" /></span>
                                                <div><p className="font-semibold text-slate-800">{client.name}</p><p className="text-xs text-slate-400">{client.address || 'Sin dirección registrada'}</p></div>
                                            </div>
                                        </td>
                                        <td className="px-4 py-3 text-slate-600">{client.province || '—'}</td>
                                        <td className="px-4 py-3 text-slate-600">{client.document || '—'}</td>
                                        <td className="px-4 py-3 text-xs text-slate-500">{client.email || client.phone || '—'}</td>
                                        <td className="px-4 py-3"><span className={client.is_active ? 'rounded-full bg-emerald-50 px-2 py-1 text-xs font-semibold text-emerald-700' : 'rounded-full bg-amber-50 px-2 py-1 text-xs font-semibold text-amber-700'}>{client.is_active ? 'Activo' : 'Inactivo'}</span></td>
                                        <td className="px-4 py-3"><div className="flex justify-end gap-1"><Button variant="ghost" size="icon" onClick={() => showForm(client)}><Edit3 className="size-4" /></Button><Button variant="ghost" size="icon" onClick={() => remove(client)} className="text-rose-500"><Trash2 className="size-4" /></Button></div></td>
                                    </tr>
                                ))}
                                {clients.data.length === 0 && <tr><td colSpan={6} className="px-4 py-12 text-center text-sm text-slate-400">No se encontraron clientes.</td></tr>}
                            </tbody>
                        </table>
                    </div>
                    <div className="mt-4 border-t border-slate-100 pt-4"><Pagination data={clients} /></div>
                </div>
            </div>

            <Dialog open={open} onOpenChange={setOpen}>
                <DialogContent className="sm:max-w-xl">
                    <DialogHeader><DialogTitle>{editing ? 'Editar cliente' : 'Nuevo cliente'}</DialogTitle></DialogHeader>
                    <form onSubmit={submit} className="space-y-4">
                        <div className="space-y-1.5"><Label>Nombre *</Label><Input value={form.data.name} onChange={(e) => form.setData('name', e.target.value)} />{form.errors.name && <p className="text-xs text-red-600">{form.errors.name}</p>}</div>
                        <div className="grid grid-cols-2 gap-3">
                            <div className="space-y-1.5"><Label>RUC o DNI</Label><Input value={form.data.document} onChange={(e) => form.setData('document', e.target.value)} />{form.errors.document && <p className="text-xs text-red-600">{form.errors.document}</p>}</div>
                            <div className="space-y-1.5"><Label>Provincia</Label><Input value={form.data.province} onChange={(e) => form.setData('province', e.target.value)} /></div>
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
