import { ScanBarcode, Search } from 'lucide-react'
import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from 'react'
import type { Product } from '@/types'

export interface PickerProduct extends Omit<Product, 'laboratory'> {
    laboratory?: { id: number; name: string } & Record<string, unknown>
}

interface Props {
    onPick: (product: PickerProduct) => void
    /** En salidas no se puede elegir un producto sin stock */
    requireStock?: boolean
    placeholder?: string
    autoFocus?: boolean
}

export interface ProductPickerHandle {
    focus: () => void
}

const normalizeCode = (value: string) => value.trim().toUpperCase()

/**
 * Buscador de productos pensado para el almacén:
 * - Funciona con lector de código de barras: el lector "escribe" el código y pulsa Enter.
 * - Con teclado: escribe nombre o código, muévete con ↑ ↓ y elige con Enter.
 */
export const ProductPicker = forwardRef<ProductPickerHandle, Props>(function ProductPicker(
    { onPick, requireStock = false, placeholder = 'Escanea el código de barras o escribe el nombre / código del producto', autoFocus = false },
    ref,
) {
    const [query, setQuery] = useState('')
    const [results, setResults] = useState<PickerProduct[]>([])
    const [loading, setLoading] = useState(false)
    const [active, setActive] = useState(0)
    const [open, setOpen] = useState(false)
    const [notice, setNotice] = useState<string | null>(null)
    const input = useRef<HTMLInputElement>(null)
    const lastRequest = useRef(0)

    useImperativeHandle(ref, () => ({ focus: () => input.current?.focus() }))

    async function fetchResults(term: string): Promise<PickerProduct[]> {
        const id = ++lastRequest.current
        setLoading(true)

        try {
            const res = await fetch(`/products/search?q=${encodeURIComponent(term)}`, { headers: { Accept: 'application/json' } })
            const data: PickerProduct[] = res.ok ? await res.json() : []

            if (id === lastRequest.current) {
                setResults(data)
                setActive(0)
            }

            return data
        } catch {
            return []
        } finally {
            if (id === lastRequest.current) {
                setLoading(false)
            }
        }
    }

    useEffect(() => {
        const term = query.trim()

        if (term.length < 2) {
            setResults([])

            return
        }

        const timer = setTimeout(() => fetchResults(term), 220)

        return () => clearTimeout(timer)
    }, [query])

    function pick(product: PickerProduct | undefined) {
        if (!product) {
            return
        }

        if (requireStock && product.current_stock <= 0) {
            setNotice(`${product.name} no tiene stock disponible.`)

            return
        }

        onPick(product)
        setQuery('')
        setResults([])
        setOpen(false)
        setNotice(null)
        input.current?.focus()
    }

    async function onEnter() {
        const term = query.trim()

        if (!term) {
            return
        }

        // El lector de barras pulsa Enter apenas termina de escribir: buscamos al instante
        const list = results.length && !loading ? results : await fetchResults(term)
        const code = normalizeCode(term)
        const exact = list.find((p) => normalizeCode(p.barcode ?? '') === code || normalizeCode(p.sku ?? '') === code.padStart(5, '0'))

        if (exact) {
            pick(exact)
        } else if (list.length === 1) {
            pick(list[0])
        } else if (list.length > 1) {
            pick(list[active])
        } else {
            setNotice(`No se encontró "${term}". Revisa el código o busca por nombre.`)
        }
    }

    return (
        <div className="relative">
            <div className="flex items-center gap-2 rounded-md border border-slate-300 bg-white px-3 focus-within:border-[#004f7d] focus-within:ring-1 focus-within:ring-[#004f7d] dark:border-white/15 dark:bg-[#0f1d29]">
                <ScanBarcode className="size-4 shrink-0 text-slate-500" />
                <input
                    ref={input}
                    value={query}
                    autoFocus={autoFocus}
                    onChange={(e) => {
                        setQuery(e.target.value)
                        setOpen(true)
                        setNotice(null)
                    }}
                    onFocus={() => setOpen(true)}
                    onBlur={() => setTimeout(() => setOpen(false), 150)}
                    onKeyDown={(e) => {
                        if (e.key === 'ArrowDown') {
                            e.preventDefault()
                            setActive((a) => Math.min(a + 1, results.length - 1))
                        } else if (e.key === 'ArrowUp') {
                            e.preventDefault()
                            setActive((a) => Math.max(a - 1, 0))
                        } else if (e.key === 'Enter') {
                            e.preventDefault()
                            onEnter()
                        } else if (e.key === 'Escape') {
                            setOpen(false)
                        }
                    }}
                    placeholder={placeholder}
                    className="h-10 min-w-0 flex-1 bg-transparent text-sm text-slate-900 outline-none placeholder:text-slate-400 dark:text-white"
                />
                {loading ? (
                    <span className="size-4 animate-spin rounded-full border-2 border-slate-200 border-t-slate-500" />
                ) : (
                    <Search className="size-4 text-slate-400" />
                )}
            </div>

            {notice && <p className="mt-1 text-sm text-rose-600 dark:text-rose-300">{notice}</p>}

            {open && results.length > 0 && (
                <div className="absolute inset-x-0 top-full z-40 mt-1 max-h-80 overflow-y-auto rounded-md border border-slate-300 bg-white shadow-lg dark:border-white/10 dark:bg-[#13222f]">
                    {results.map((p, i) => {
                        const out = p.current_stock <= 0
                        const disabled = requireStock && out

                        return (
                            <button
                                key={p.id}
                                type="button"
                                onMouseDown={(e) => e.preventDefault()}
                                onMouseEnter={() => setActive(i)}
                                onClick={() => pick(p)}
                                className={`flex w-full items-center gap-3 border-b border-slate-100 px-3 py-2 text-left last:border-0 dark:border-white/5 ${active === i ? 'bg-slate-100 dark:bg-white/8' : ''} ${disabled ? 'opacity-50' : ''}`}
                            >
                                <span className="w-14 shrink-0 font-mono text-xs text-slate-500">{p.sku}</span>
                                <span className="min-w-0 flex-1">
                                    <span className="block truncate text-sm text-slate-900 dark:text-slate-100">{p.name}</span>
                                    <span className="block truncate text-xs text-slate-500">{p.laboratory?.name}</span>
                                </span>
                                <span className={`shrink-0 text-sm tabular-nums ${out ? 'text-rose-600' : 'text-slate-700 dark:text-slate-300'}`}>
                                    {out ? 'Sin stock' : `Stock ${p.current_stock.toLocaleString('es-PE')}`}
                                </span>
                            </button>
                        )
                    })}
                </div>
            )}

            {open && !loading && query.trim().length >= 2 && results.length === 0 && (
                <div className="absolute inset-x-0 top-full z-40 mt-1 rounded-md border border-slate-300 bg-white p-3 text-sm text-slate-500 shadow-lg dark:border-white/10 dark:bg-[#13222f]">
                    No hay productos con "{query.trim()}".
                </div>
            )}
        </div>
    )
})
