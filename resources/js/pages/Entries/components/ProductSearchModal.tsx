"use client"

import { Search, Package, ChevronRight } from 'lucide-react'
import { useState, useRef } from 'react'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import type { SelectOption, Product } from '@/types'

interface Props {
    categories: SelectOption[]
    onProductSelect: (product: Product) => void
}

export function ProductSearch({ categories, onProductSelect }: Props) {
    const [query, setQuery] = useState('')
    const [searchResults, setSearchResults] = useState<Product[]>([])
    const [searching, setSearching] = useState(false)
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

        if (value.trim().length < 2 && activeCategoryId === null) {
            setSearchResults([])

            return
        }

        doSearch(value, activeCategoryId)
    }

    function handleCategoryFilter(categoryId: number | null) {
        setActiveCategoryId(categoryId)
        doSearch(query, categoryId)
    }

    function handleSelect(product: Product) {
        onProductSelect(product)
        setQuery('')
        setSearchResults([])
    }

    return (
        <Card className="border-slate-100 shadow-sm bg-white rounded-xl py-4">
            <CardHeader className="border-b border-slate-50 flex items-center  py-0!">
                <CardTitle className=" text-xs font-bold uppercase tracking-wider text-slate-400">
                    Selección de Medicamento
                </CardTitle>
            </CardHeader>
            <CardContent className="px-4 flex flex-col gap-4">
                <div className="relative">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                    <Input
                        className="pl-9 h-10 border-slate-200 outline-none  rounded-xl"
                        placeholder="Escribe el código o nombre del fármaco..."
                        value={query}
                        onChange={(e) => handleQueryChange(e.target.value)}
                    />

                    {/* Desplegable flotante de coincidencias */}
                    {(searchResults.length > 0 || searching) && (
                        <div className="absolute z-50 top-full left-0 right-0 mt-1 bg-white border border-slate-100 rounded-xl shadow-2xl max-h-52 overflow-y-auto text-xs font-medium">
                            {searching && <p className="px-4 py-2.5 text-slate-400 animate-pulse">Buscando coincidencia...</p>}
                            {!searching && searchResults.map((p) => (
                                <button
                                    key={p.id}
                                    type="button"
                                    onClick={() => handleSelect(p)}
                                    className="w-full flex items-center justify-between px-4 py-2.5 hover:bg-slate-50 border-b border-slate-50 last:border-0 text-left transition-colors group"
                                >
                                    <div className="flex items-center gap-2 min-w-0 pr-2">
                                        <div className="p-1.5 bg-slate-50 rounded-md group-hover:bg-primary/5 group-hover:text-primary transition-colors">
                                            <Package className="h-3.5 w-3.5" />
                                        </div>
                                        <div className="min-w-0">
                                            <span className="font-bold text-slate-800 block truncate">{p.name}</span>
                                            {p.sku && <span className="text-[10px] font-mono text-slate-400">SKU: {p.sku}</span>}
                                        </div>
                                    </div>
                                    <div className="flex items-center gap-2 shrink-0">
                                        <Badge variant="secondary" className="text-[10px] font-mono font-bold bg-slate-100 text-slate-600 rounded-md">
                                            Stock: {p.current_stock}
                                        </Badge>
                                        <ChevronRight className="h-3.5 w-3.5 text-slate-300 group-hover:text-slate-500 transition-colors" />
                                    </div>
                                </button>
                            ))}
                        </div>
                    )}
                </div>

                <div className="flex flex-wrap gap-1.5">
                    <button
                        type="button"
                        onClick={() => handleCategoryFilter(null)}
                        className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-all ${activeCategoryId === null ? 'bg-primary text-primary-foreground shadow-sm' : 'bg-slate-50 border border-slate-150 text-slate-500 hover:bg-slate-100'
                            }`}
                    >
                        Todos
                    </button>
                    {categories.map((c) => (
                        <button
                            key={c.id}
                            type="button"
                            onClick={() => handleCategoryFilter(activeCategoryId === c.id ? null : c.id)}
                            className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-all ${activeCategoryId === c.id ? 'bg-primary text-primary-foreground shadow-sm' : 'bg-slate-50 border border-slate-150 text-slate-500 hover:bg-slate-100'
                                }`}
                        >
                            {c.name}
                        </button>
                    ))}
                </div>
            </CardContent>
        </Card>
    )
}