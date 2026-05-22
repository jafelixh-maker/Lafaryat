import { Search, Package, ChevronRight } from 'lucide-react'
import { useState, useEffect, useRef } from 'react'
import { StatusBadge } from '@/components/StatusBadge'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
    Dialog, DialogContent, DialogHeader, DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import type { Product, Batch } from '@/types'

interface Props {
    open: boolean
    onOpenChange: (open: boolean) => void
    onSelect: (product: Product, batch: Batch | null) => void
    showBatches: boolean
}

function SearchContent({ onOpenChange, onSelect, showBatches }: Omit<Props, 'open'>) {
    const [query, setQuery] = useState('')
    const [results, setResults] = useState<Product[]>([])
    const [selected, setSelected] = useState<Product | null>(null)
    const [loading, setLoading] = useState(false)
    const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null)

    // Solo se encarga de hacer fetch — nunca llama setState síncronamente
    useEffect(() => {
        if (query.trim().length < 2) {
            return
        }

        if (debounceRef.current) {
            clearTimeout(debounceRef.current)
        }

        debounceRef.current = setTimeout(async () => {
            setLoading(true)

            try {
                const res = await fetch(`/products/search?q=${encodeURIComponent(query)}`)
                const data = await res.json()
                setResults(data)
            } catch {
                setResults([])
            } finally {
                setLoading(false)
            }
        }, 300)

        return () => {
            if (debounceRef.current) {
                clearTimeout(debounceRef.current)
            }
        }
    }, [query])

    // El reset de results se hace en el onChange, no en un effect
    function handleQueryChange(value: string) {
        setQuery(value)

        if (value.trim().length < 2) {
            setResults([])
            setLoading(false)
        }
    }

    function handleSelectProduct(product: Product) {
        const batches = product.active_batches ?? []

        if (!showBatches && batches.length === 0) {
            return
        }

        setSelected(product)
    }

    function handleSelectBatch(batch: Batch) {
        if (!selected) {
            return
        }

        onSelect(selected, batch)
        onOpenChange(false)
    }

    function handleNewBatch() {
        if (!selected) {
            return
        }

        onSelect(selected, null)
        onOpenChange(false)
    }

    return (
        <>
            {!selected ? (
                <div className="space-y-3">
                    <div className="relative">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                        <Input
                            className="pl-9"
                            placeholder="Nombre, SKU o código de barras..."
                            value={query}
                            onChange={(e) => handleQueryChange(e.target.value)}
                            autoFocus
                        />
                    </div>

                    <div className="min-h-[200px] max-h-[320px] overflow-y-auto space-y-1">
                        {loading && (
                            <p className="text-center text-sm text-gray-400 py-8">Buscando...</p>
                        )}
                        {!loading && query.length >= 2 && results.length === 0 && (
                            <p className="text-center text-sm text-gray-400 py-8">
                                No se encontraron productos
                            </p>
                        )}
                        {!loading && query.length < 2 && (
                            <p className="text-center text-sm text-gray-400 py-8">
                                Escribe al menos 2 caracteres para buscar
                            </p>
                        )}
                        {results.map((product) => {
                            const hasStock = product.current_stock > 0
                            const disabled = !showBatches && !hasStock

                            return (
                                <button
                                    key={product.id}
                                    type="button"
                                    disabled={disabled}
                                    onClick={() => handleSelectProduct(product)}
                                    className="w-full flex items-center justify-between p-3 rounded-lg hover:bg-gray-50 border border-transparent hover:border-gray-200 transition-colors text-left disabled:opacity-40 disabled:cursor-not-allowed"
                                >
                                    <div className="flex items-center gap-3">
                                        <Package className="h-5 w-5 text-gray-400 shrink-0" />
                                        <div>
                                            <p className="text-sm font-medium text-gray-900">{product.name}</p>
                                            <p className="text-xs text-gray-500">
                                                {product.laboratory?.name}
                                                {product.sku && ` · SKU: ${product.sku}`}
                                            </p>
                                        </div>
                                    </div>
                                    <div className="flex items-center gap-2">
                                        <Badge variant={hasStock ? 'secondary' : 'outline'} className="text-xs">
                                            Stock: {product.current_stock}
                                        </Badge>
                                        <ChevronRight className="h-4 w-4 text-gray-400" />
                                    </div>
                                </button>
                            )
                        })}
                    </div>
                </div>
            ) : (
                <div className="space-y-3">
                    <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => setSelected(null)}
                        className="text-gray-500 -ml-2"
                    >
                        ← Volver a búsqueda
                    </Button>

                    <div className="min-h-[200px] max-h-[320px] overflow-y-auto space-y-1">
                        {showBatches && (
                            <button
                                type="button"
                                onClick={handleNewBatch}
                                className="w-full flex items-center justify-between p-3 rounded-lg border-2 border-dashed border-blue-200 hover:border-blue-400 hover:bg-blue-50 transition-colors text-left"
                            >
                                <div>
                                    <p className="text-sm font-medium text-blue-700">+ Crear lote nuevo</p>
                                    <p className="text-xs text-blue-500">
                                        Ingresa el nº de lote y fecha de vencimiento en el detalle
                                    </p>
                                </div>
                            </button>
                        )}

                        {(selected.active_batches ?? []).length === 0 && !showBatches && (
                            <p className="text-center text-sm text-gray-400 py-8">
                                Este producto no tiene lotes con stock disponible
                            </p>
                        )}

                        {(selected.active_batches ?? []).map((batch) => (
                            <button
                                key={batch.id}
                                type="button"
                                onClick={() => handleSelectBatch(batch)}
                                className="w-full flex items-center justify-between p-3 rounded-lg hover:bg-gray-50 border border-transparent hover:border-gray-200 transition-colors text-left"
                            >
                                <div>
                                    <p className="text-sm font-mono font-medium text-gray-900">
                                        {batch.batch_number}
                                    </p>
                                    <p className="text-xs text-gray-500">
                                        Vence: {new Date(batch.expiration_date).toLocaleDateString('es-PE')}
                                    </p>
                                </div>
                                <div className="flex items-center gap-2">
                                    <Badge variant="secondary">Stock: {batch.current_quantity}</Badge>
                                    <StatusBadge status={batch.status} />
                                </div>
                            </button>
                        ))}
                    </div>
                </div>
            )}
        </>
    )
}

export function ProductSearchModal({ open, onOpenChange, onSelect, showBatches }: Props) {
    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="sm:max-w-lg">
                <DialogHeader>
                    <DialogTitle>Buscar producto</DialogTitle>
                </DialogHeader>
                {open && (
                    <SearchContent
                        onOpenChange={onOpenChange}
                        onSelect={onSelect}
                        showBatches={showBatches}
                    />
                )}
            </DialogContent>
        </Dialog>
    )
}