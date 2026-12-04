import { Search, X } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Field } from '@/components/doc-form'

export interface ClientOption {
    id: number
    name: string
    document: string | null
    province: string | null
}

const normalize = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()

/** Buscador de clientes por nombre, RUC/DNI o ciudad. Enter elige el primero. */
export function ClientPicker({ clients, selected, onSelect, autoFocus = false }: {
    clients: ClientOption[]
    selected: ClientOption | null
    onSelect: (c: ClientOption | null) => void
    autoFocus?: boolean
}) {
    const [query, setQuery] = useState('')
    const [open, setOpen] = useState(false)

    const matches = useMemo(() => {
        const q = normalize(query.trim())

        return (q ? clients.filter((c) => normalize(`${c.name} ${c.document ?? ''} ${c.province ?? ''}`).includes(q)) : clients).slice(0, 40)
    }, [clients, query])

    if (selected) {
        return (
            <Field label="Cliente">
                <span className="flex h-9 items-center gap-2 rounded-md border border-slate-300 bg-slate-50 px-2.5 text-sm dark:border-white/15 dark:bg-white/5">
                    <span className="min-w-0 flex-1 truncate">
                        <b className="font-semibold">{selected.name}</b>
                        <span className="text-slate-500">{[selected.document, selected.province].filter(Boolean).map((t) => ` · ${t}`).join('')}</span>
                    </span>
                    <button type="button" onClick={() => onSelect(null)} className="text-slate-400 hover:text-rose-600" title="Cambiar cliente">
                        <X className="size-4" />
                    </button>
                </span>
            </Field>
        )
    }

    return (
        <div className="relative">
            <Field label="Cliente">
                <span className="flex items-center gap-2 rounded-md border border-slate-300 bg-white px-2.5 focus-within:border-[#004f7d] focus-within:ring-1 focus-within:ring-[#004f7d] dark:border-white/15 dark:bg-[#0f1d29]">
                    <Search className="size-4 text-slate-400" />
                    <input
                        autoFocus={autoFocus}
                        value={query}
                        onChange={(e) => {
                            setQuery(e.target.value)
                            setOpen(true)
                        }}
                        onFocus={() => setOpen(true)}
                        onBlur={() => setTimeout(() => setOpen(false), 150)}
                        onKeyDown={(e) => {
                            if (e.key === 'Enter' && matches[0]) {
                                e.preventDefault()
                                onSelect(matches[0])
                            }
                        }}
                        placeholder="Nombre, RUC o ciudad"
                        className="h-9 min-w-0 flex-1 bg-transparent text-sm outline-none"
                    />
                </span>
            </Field>
            {open && (
                <ul className="absolute inset-x-0 top-full z-30 mt-1 max-h-72 overflow-y-auto rounded-md border border-slate-300 bg-white shadow-lg dark:border-white/10 dark:bg-[#13222f]">
                    {matches.length === 0 && <li className="p-3 text-sm text-slate-500">No hay clientes con ese dato. Regístralo primero en Clientes.</li>}
                    {matches.map((c) => (
                        <li key={c.id}>
                            <button
                                type="button"
                                onMouseDown={(e) => e.preventDefault()}
                                onClick={() => onSelect(c)}
                                className="flex w-full items-baseline gap-2 border-b border-slate-100 px-3 py-2 text-left text-sm last:border-0 hover:bg-slate-100 dark:border-white/5 dark:hover:bg-white/5"
                            >
                                <span className="min-w-0 flex-1 truncate">{c.name}</span>
                                <span className="shrink-0 text-xs text-slate-500">{[c.document, c.province].filter(Boolean).join(' · ')}</span>
                            </button>
                        </li>
                    ))}
                </ul>
            )}
        </div>
    )
}
