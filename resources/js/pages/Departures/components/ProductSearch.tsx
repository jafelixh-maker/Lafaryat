"use client"

import { Search, Layers } from 'lucide-react'
import { useState, useRef } from 'react'
import { StatusBadge } from '@/components/StatusBadge'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import type { SelectOption, Product, Batch } from '@/types'

interface Props {
    categories: SelectOption[]
    onBatchSelect: (product: Product, batch: Batch) => void
}

export function ProductSearch({ categories, onBatchSelect }: Props) {
    const [query, setQuery] = useState('')
    const [searchResults, setSearchResults] = useState<Product[]>([])
    const [searching, setSearching] = useState(false)
    const [selectedProduct, setSelectedProduct] = useState<Product | null>(null)
    const [activeCategoryId, setActiveCategoryId] = useState<number | null>(null)
    const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null)

    function doSearch(value: string, categoryId: number | null) {

        if (debounceRef.current) {
            clearTimeout(debounceRef.current)
        }

        if (value.trim().length < 2 && categoryId === null) {
            setSearchResults([])

            return
        }

        debounceRef.current = setTimeout(async () => {
            setSearching(true)

            try {
                const params = new URLSearchParams()

                if (value.trim().length >= 2) {
                    params.set('q', value)
                }

                if (categoryId !== null) {
                    params.set('category_id', categoryId.toString())
                }

                const res = await fetch(`/products/search?${params.toString()}`)
                const data = await res.json()
                setSearchResults(data)
            } catch {
                setSearchResults([])
            } finally {
                setSearching(false)
            }
        }, 300)
    }

    function handleQueryChange(value: string) {
        setQuery(value)
        setSelectedProduct(null)

        if (value.trim().length < 2 && activeCategoryId === null) {
            setSearchResults([])

            return
        }

        doSearch(value, activeCategoryId)
    }

    return (
        <Card className="border-slate-100 shadow-sm bg-white overflow-visible">
            <CardContent className="space-y-3">
                <div className="flex items-center justify-between border-b border-slate-50 pb-2">
                    <Label className="text-xs font-bold uppercase tracking-wider text-slate-400">Selección de Medicamento</Label>
                </div>

                <div className="relative">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                    <Input
                        className="pl-9 h-10 border-slate-200 outline-none  rounded-xl"
                        placeholder="Escribe el código o nombre del fármaco..."
                        value={query}
                        onChange={(e) => handleQueryChange(e.target.value)}
                    />

                    {/* Dropdown de Resultados */}
                    {(searchResults.length > 0 || searching) && (
                        <div className="absolute z-50 top-full left-0 right-0 mt-1 bg-white border border-slate-100 rounded-xl shadow-xl max-h-52 overflow-y-auto custom-scrollbar">
                            {searching ? (
                                <p className="px-4 py-3 text-xs font-semibold text-slate-400 animate-pulse">Buscando en la base de datos...</p>
                            ) : (
                                searchResults.map((p) => (
                                    <button
                                        key={p.id}
                                        type="button"
                                        disabled={p.current_stock <= 0}
                                        onClick={() => {
                                            setSelectedProduct(p)
                                            setQuery(p.name)
                                            setSearchResults([])
                                        }}
                                        className="w-full flex items-center justify-between px-4 py-3 hover:bg-slate-50/80 text-left text-xs border-b border-slate-50 last:border-0 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                                    >
                                        <div className="min-w-0 flex-1 pr-4">
                                            <p className="font-bold text-slate-800 truncate">{p.name}</p>
                                            {p.sku && <p className="text-[10px] font-mono font-bold text-slate-400 mt-0.5">{p.sku}</p>}
                                        </div>
                                        <Badge variant="secondary" className="rounded-md font-bold text-[10px] bg-primary/10 text-primary border-0">
                                            Stock: {p.current_stock}
                                        </Badge>
                                    </button>
                                ))
                            )}
                        </div>
                    )}
                </div>

                {/* Categorías */}
                <div className="flex flex-wrap gap-1.5 pt-1">
                    <button
                        type="button"
                        onClick={() => {
                            setActiveCategoryId(null); doSearch(query, null);
                        }}
                        className={`px-3 py-1 rounded-lg text-xs font-semibold tracking-wide transition-all ${activeCategoryId === null ? 'bg-primary text-white' : 'bg-slate-100 text-slate-600'}`}
                    >
                        Todos
                    </button>
                    {categories.map((c) => (
                        <button
                            key={c.id}
                            type="button"
                            onClick={() => {
                                const id = activeCategoryId === c.id ? null : c.id;
                                setActiveCategoryId(id);
                                doSearch(query, id);
                            }}
                            className={`px-3 py-1 rounded-lg text-xs font-semibold tracking-wide transition-all ${activeCategoryId === c.id ? 'bg-primary text-white' : 'bg-slate-100 text-slate-600'}`}
                        >
                            {c.name}
                        </button>
                    ))}
                </div>

                {/* Despliegue de lotes */}
                {selectedProduct && (
                    <div className="bg-slate-50/80 border border-slate-100 rounded-xl p-4 space-y-2.5 animate-fadeIn">
                        <p className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                            <Layers className="h-3.5 w-3.5 text-primary" />
                            Lotes activos para: <span className="text-primary font-extrabold">{selectedProduct.name}</span>
                        </p>
                        <div className="grid grid-cols-1 gap-1.5 max-h-44 overflow-y-auto">
                            {(selectedProduct.active_batches ?? []).map((batch) => (
                                <button
                                    key={batch.id}
                                    type="button"
                                    onClick={() => {
                                        onBatchSelect(selectedProduct, batch)
                                        setQuery('')
                                        setSelectedProduct(null)
                                    }}
                                    className="w-full flex items-center justify-between px-3 py-2.5 bg-white rounded-xl border border-slate-100 hover:border-primary shadow-sm text-left group"
                                >
                                    <div className="flex items-center gap-4">
                                        <span className="font-mono font-bold text-xs text-primary bg-primary/5 px-2 py-0.5 rounded-md">{batch.batch_number}</span>
                                        <span className="text-xs text-slate-400">Vence: {batch.expiration_date ? new Date(batch.expiration_date).toLocaleDateString('es-PE') : 'sin fecha'}</span>
                                    </div>
                                    <div className="flex items-center gap-2">
                                        <span className="text-[11px] font-bold text-slate-500 bg-slate-100 px-2 py-0.5 rounded-md">Disp: {batch.current_quantity} u.</span>
                                        <StatusBadge status={batch.status} />
                                    </div>
                                </button>
                            ))}
                        </div>
                    </div>
                )}
            </CardContent>
        </Card>
    )
}