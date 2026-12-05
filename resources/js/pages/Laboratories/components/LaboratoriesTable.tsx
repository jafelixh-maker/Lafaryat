import { useForm } from '@inertiajs/react'
import { Pencil, Search, Trash2 } from 'lucide-react'
import { useMemo, useState } from 'react'
import { ConfirmDialog } from '@/components/ConfirmDialog'
import { Notice, Panel, tdClass, thClass } from '@/components/doc-form'
import type { Laboratory } from '@/types'

interface Props {
    laboratories: Laboratory[]
    onEdit: (laboratory: Laboratory) => void
}

const normalize = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()

export function LaboratoriesTable({ laboratories, onEdit }: Props) {
    const [deleting, setDeleting] = useState<Laboratory | null>(null)
    const [query, setQuery] = useState('')
    const [onlyNoRuc, setOnlyNoRuc] = useState(false)
    const { delete: destroy, processing } = useForm()

    const noRuc = laboratories.filter((l) => !l.ruc).length

    const visible = useMemo(() => {
        const q = normalize(query.trim())

        return laboratories.filter((l) => (!onlyNoRuc || !l.ruc) && (!q || normalize(`${l.name} ${l.ruc ?? ''}`).includes(q)))
    }, [laboratories, query, onlyNoRuc])

    function handleDelete() {
        if (!deleting) {
            return
        }

        destroy(`/laboratories/${deleting.id}`, {
            onSuccess: () => setDeleting(null),
        })
    }

    if (laboratories.length === 0) {
        return <Notice tone="info">No hay laboratorios registrados.</Notice>
    }

    return (
        <>
            <Panel>
                <div className="flex flex-wrap items-center gap-3 border-b border-slate-200 px-4 py-2.5 dark:border-white/10">
                    <span className="flex min-w-64 flex-1 items-center gap-2 rounded-md border border-slate-300 bg-white px-2.5 focus-within:border-[#004f7d] focus-within:ring-1 focus-within:ring-[#004f7d] sm:max-w-sm dark:border-white/15 dark:bg-[#0f1d29]">
                        <Search className="size-4 text-slate-400" />
                        <input
                            value={query}
                            onChange={(e) => setQuery(e.target.value)}
                            placeholder="Buscar por nombre o RUC"
                            className="h-9 min-w-0 flex-1 bg-transparent text-sm outline-none"
                        />
                    </span>
                    {noRuc > 0 && (
                        <label className="flex items-center gap-2 text-sm text-slate-600 dark:text-slate-300">
                            <input type="checkbox" checked={onlyNoRuc} onChange={(e) => setOnlyNoRuc(e.target.checked)} className="size-4 accent-[#004f7d]" />
                            Solo sin RUC ({noRuc})
                        </label>
                    )}
                </div>

                <div className="overflow-x-auto">
                    <table className="w-full min-w-[720px] text-sm">
                        <thead>
                            <tr>
                                <th className={thClass}>Laboratorio</th>
                                <th className={`${thClass} w-36`}>RUC</th>
                                <th className={thClass}>Contacto</th>
                                <th className={`${thClass} w-24 text-right`}>Productos</th>
                                <th className={`${thClass} w-24`}>Estado</th>
                                <th className={`${thClass} w-20`} />
                            </tr>
                        </thead>
                        <tbody>
                            {visible.length === 0 && (
                                <tr>
                                    <td colSpan={6} className="px-4 py-8 text-center text-sm text-slate-500">No hay laboratorios con ese dato.</td>
                                </tr>
                            )}
                            {visible.map((lab) => (
                                <tr key={lab.id} className={lab.is_active ? '' : 'text-slate-400'}>
                                    <td className={tdClass}>
                                        <span className="block font-medium text-slate-900 dark:text-white">{lab.name}</span>
                                        {lab.address && <span className="block text-xs text-slate-500">{lab.address}</span>}
                                    </td>
                                    <td className={`${tdClass} tabular-nums`}>
                                        {lab.ruc ?? <span className="text-xs font-medium text-amber-700 dark:text-amber-400">Falta RUC</span>}
                                    </td>
                                    <td className={`${tdClass} text-slate-600 dark:text-slate-300`}>
                                        {lab.phone && <a href={`tel:${lab.phone}`} className="block hover:text-[#004f7d]">{lab.phone}</a>}
                                        {lab.email && <a href={`mailto:${lab.email}`} className="block truncate text-xs hover:text-[#004f7d]">{lab.email}</a>}
                                        {!lab.phone && !lab.email && <span className="text-slate-400">—</span>}
                                    </td>
                                    <td className={`${tdClass} text-right tabular-nums`}>{lab.products_count ?? 0}</td>
                                    <td className={tdClass}>
                                        <span className={`rounded px-2 py-0.5 text-xs font-semibold ${lab.is_active ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-300' : 'bg-slate-100 text-slate-500 dark:bg-white/5'}`}>
                                            {lab.is_active ? 'Activo' : 'Inactivo'}
                                        </span>
                                    </td>
                                    <td className={`${tdClass} whitespace-nowrap text-right`}>
                                        <button type="button" onClick={() => onEdit(lab)} className="rounded p-1.5 text-slate-500 hover:bg-slate-100 hover:text-[#004f7d] dark:hover:bg-white/5" title="Editar">
                                            <Pencil className="size-4" />
                                        </button>
                                        <button type="button" onClick={() => setDeleting(lab)} className="rounded p-1.5 text-slate-500 hover:bg-rose-50 hover:text-rose-600" title="Eliminar">
                                            <Trash2 className="size-4" />
                                        </button>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </Panel>

            <ConfirmDialog
                open={!!deleting}
                onOpenChange={(open) => !open && setDeleting(null)}
                title="¿Eliminar laboratorio?"
                description={`Se eliminará "${deleting?.name}". Solo se puede si no tiene productos activos.`}
                confirmLabel={processing ? 'Eliminando...' : 'Eliminar'}
                variant="destructive"
                onConfirm={handleDelete}
            />
        </>
    )
}
