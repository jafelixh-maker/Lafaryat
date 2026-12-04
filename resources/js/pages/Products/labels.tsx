import { Head, Link } from '@inertiajs/react'
import { ArrowLeft, Printer } from 'lucide-react'
import { Barcode } from '@/components/barcode'
import { Button } from '@/components/ui/button'

interface LabelProduct {
    id: number
    name: string
    sku: string | null
    barcode: string | null
    laboratory: string | null
}

/** Etiquetas con código de barras para pegar en los productos o en los estantes */
export default function ProductLabels({ products, total, filters }: { products: LabelProduct[]; total: number; filters: Record<string, string> }) {
    const back = `/products${Object.keys(filters).length ? `?${new URLSearchParams(filters).toString()}` : ''}`

    return (
        <>
            <Head title="Etiquetas" />
            <div className="lafaryat-page">
                <div className="lafaryat-page-header print:hidden">
                    <div>
                        <h1>Etiquetas con código de barras</h1>
                        <p>
                            {products.length} etiqueta{products.length === 1 ? '' : 's'} según el filtro de Productos
                            {total > products.length && ` (se muestran las primeras ${products.length} de ${total}; filtra por laboratorio para imprimir el resto)`}.
                        </p>
                    </div>
                    <div className="flex gap-2">
                        <Button variant="outline" asChild>
                            <Link href={back}><ArrowLeft className="mr-2 size-4" /> Volver</Link>
                        </Button>
                        <Button onClick={() => window.print()}>
                            <Printer className="mr-2 size-4" /> Imprimir
                        </Button>
                    </div>
                </div>

                <div className="lafaryat-print-area grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 print:grid-cols-3 print:gap-2">
                    {products.map((p) => (
                        <div key={p.id} className="flex break-inside-avoid flex-col items-center rounded-lg border border-slate-200 bg-white p-2.5 text-center text-black print:rounded-none print:border-slate-300">
                            <p className="line-clamp-2 min-h-[2.2em] text-[11px] font-bold leading-tight">{p.name}</p>
                            <p className="mb-1 text-[10px] text-slate-600">{[p.sku && `Cód. ${p.sku}`, p.laboratory].filter(Boolean).join(' · ')}</p>
                            <Barcode value={p.barcode} height={40} className="h-14 w-full" />
                        </div>
                    ))}
                </div>
            </div>
        </>
    )
}
