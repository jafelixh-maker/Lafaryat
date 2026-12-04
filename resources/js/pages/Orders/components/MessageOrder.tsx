import { ArrowLeft, ClipboardPaste, MessageSquareText, Sparkles, UserRound } from 'lucide-react'
import { useMemo, useState } from 'react'
import { QtyStepper } from '@/components/qty-stepper'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { parseOrderMessage } from '@/lib/order-message'
import type { CatalogItem, Confidence, NamedItem } from '@/lib/order-message'

interface Row<P> {
    key: number
    raw: string
    productId: number | null
    quantity: number
    quantityGiven: boolean
    confidence: Confidence
    options: P[]
}

const BADGE: Record<Confidence, { label: string; className: string }> = {
    alta: { label: 'Seguro', className: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-300' },
    revisar: { label: 'Revisa', className: 'bg-amber-100 text-amber-800 dark:bg-amber-500/15 dark:text-amber-300' },
    ninguna: { label: 'No encontrado', className: 'bg-rose-100 text-rose-800 dark:bg-rose-500/15 dark:text-rose-300' },
}

const EXAMPLE = `Hola, pedido para Botica San Juan:
3 dexametasona 4mg
2 cajas cloruro de sodio 1000ml
omeprazol 20 x 5
kealivia 10mg - 2`

/**
 * Pedido por mensaje: el representante pega lo que le escribió el cliente por WhatsApp
 * y el sistema lo convierte en productos del catálogo con su cantidad.
 */
export function MessageOrder<P extends CatalogItem, C extends NamedItem>({ open, onOpenChange, catalog, clients, onApply }: {
    open: boolean
    onOpenChange: (open: boolean) => void
    catalog: P[]
    clients: C[]
    onApply: (lines: { product: P; quantity: number }[], client: C | null) => void
}) {
    const [text, setText] = useState('')
    const [rows, setRows] = useState<Row<P>[] | null>(null)
    const [ignored, setIgnored] = useState<string[]>([])
    const [client, setClient] = useState<C | null>(null)

    const byId = useMemo(() => new Map(catalog.map((p) => [p.id, p])), [catalog])

    function read() {
        const result = parseOrderMessage(text, catalog, clients)
        setRows(result.lines.map((l) => ({
            key: l.key,
            raw: l.raw,
            productId: l.match?.id ?? null,
            quantity: l.quantity,
            quantityGiven: l.quantityGiven,
            confidence: l.confidence,
            options: [...(l.match ? [l.match] : []), ...l.alternatives],
        })))
        setIgnored(result.ignored)
        setClient(result.client)
    }

    async function pasteFromClipboard() {
        try {
            setText(await navigator.clipboard.readText())
        } catch {
            // Sin permiso para leer el portapapeles: el usuario pega con Ctrl+V
        }
    }

    function close(value: boolean) {
        onOpenChange(value)

        if (!value) {
            setRows(null)
        }
    }

    const update = (key: number, patch: Partial<Row<P>>) => setRows((r) => r?.map((row) => (row.key === key ? { ...row, ...patch } : row)) ?? null)

    const chosen = (rows ?? [])
        .map((r) => ({ row: r, product: r.productId ? byId.get(r.productId) : undefined }))
        .filter((x): x is { row: Row<P>; product: P } => !!x.product && x.product.available > 0)

    return (
        <Dialog open={open} onOpenChange={close}>
            <DialogContent className="flex max-h-[92svh] flex-col gap-0 p-0 sm:max-w-2xl">
                <DialogHeader className="border-b px-5 py-4">
                    <DialogTitle className="flex items-center gap-2">
                        <MessageSquareText className="size-5 text-[#25a244]" /> Pedido por mensaje
                    </DialogTitle>
                    <DialogDescription>
                        Pega el mensaje del cliente tal como llegó (WhatsApp, correo, nota). Reconocemos cada producto y su cantidad.
                    </DialogDescription>
                </DialogHeader>

                {rows === null ? (
                    <div className="flex-1 space-y-3 overflow-y-auto px-5 py-4">
                        <textarea
                            value={text}
                            onChange={(e) => setText(e.target.value)}
                            rows={10}
                            autoFocus
                            placeholder={EXAMPLE}
                            className="w-full resize-none rounded-xl border-2 border-slate-200 bg-[#f7faf5] p-3 font-mono text-sm leading-relaxed outline-none focus:border-[#25a244] dark:border-white/15 dark:bg-[#0f1d29]"
                        />
                        <ul className="space-y-0.5 text-xs text-slate-500">
                            <li>• Una línea por producto. La cantidad puede ir al inicio (<b>3 amoxicilina</b>) o al final (<b>amoxicilina x 3</b>, <b>- 3</b>, <b>(3)</b>).</li>
                            <li>• Se entienden abreviaturas (tab, cap, jbe, susp, amp, fco) y errores de tipeo pequeños.</li>
                            <li>• Si el mensaje menciona al cliente, lo elegimos por ti.</li>
                        </ul>
                    </div>
                ) : (
                    <div className="flex-1 space-y-3 overflow-y-auto px-5 py-4">
                        {client ? (
                            <div className="flex items-center gap-2 rounded-xl bg-sky-50 px-3 py-2 text-sm text-sky-900 dark:bg-sky-500/10 dark:text-sky-200">
                                <UserRound className="size-4" /> Cliente detectado: <b>{client.name}</b>
                                <button type="button" onClick={() => setClient(null)} className="ml-auto text-xs underline">No es este</button>
                            </div>
                        ) : null}

                        {rows.length === 0 && (
                            <p className="rounded-xl border border-dashed p-6 text-center text-sm text-slate-500">
                                No encontramos productos en el mensaje. Revisa que cada producto esté en su propia línea.
                            </p>
                        )}

                        <ul className="space-y-2">
                            {rows.map((row) => {
                                const product = row.productId ? byId.get(row.productId) : undefined
                                const short = product && row.quantity > product.available

                                return (
                                    <li key={row.key} className={`rounded-xl border p-3 ${row.productId === null ? 'border-dashed opacity-70' : 'border-slate-200 dark:border-white/10'}`}>
                                        <div className="flex items-center gap-2">
                                            <p className="min-w-0 flex-1 truncate rounded-md bg-[#e9f7e4] px-2 py-0.5 font-mono text-xs text-[#1d5e1f] dark:bg-[#25a244]/15 dark:text-[#9be28a]">“{row.raw}”</p>
                                            <span className={`shrink-0 rounded-md px-2 py-0.5 text-[11px] font-bold ${BADGE[row.confidence].className}`}>{BADGE[row.confidence].label}</span>
                                        </div>
                                        <div className="mt-2 flex flex-wrap items-center gap-2">
                                            <select
                                                value={row.productId ?? ''}
                                                onChange={(e) => update(row.key, { productId: e.target.value ? Number(e.target.value) : null })}
                                                className="h-11 min-w-0 flex-1 rounded-lg border border-slate-200 bg-white px-2 text-sm font-medium dark:border-white/15 dark:bg-[#0f1d29]"
                                            >
                                                <option value="">— No agregar —</option>
                                                {row.options.map((p) => (
                                                    <option key={p.id} value={p.id}>
                                                        {p.name}{p.laboratory ? ` · ${p.laboratory}` : ''} ({p.available > 0 ? `disp. ${p.available}` : 'sin stock'})
                                                    </option>
                                                ))}
                                            </select>
                                            <QtyStepper value={row.quantity} onChange={(v) => update(row.key, { quantity: v, quantityGiven: true })} />
                                        </div>
                                        {!row.quantityGiven && row.productId && <p className="mt-1 text-xs text-amber-700 dark:text-amber-300">El mensaje no dice cuántos: pusimos 1.</p>}
                                        {product && product.available <= 0 && <p className="mt-1 text-xs font-medium text-rose-700 dark:text-rose-300">Sin stock disponible: no se agregará.</p>}
                                        {short && product.available > 0 && <p className="mt-1 text-xs font-medium text-amber-700 dark:text-amber-300">Solo hay {product.available} disponibles: se agregarán {product.available}.</p>}
                                        {row.productId === null && row.options.length === 0 && <p className="mt-1 text-xs text-slate-500">Búscalo a mano en el catálogo.</p>}
                                    </li>
                                )
                            })}
                        </ul>

                        {ignored.length > 0 && (
                            <details className="text-xs text-slate-500">
                                <summary className="cursor-pointer">Texto que no es un producto ({ignored.length})</summary>
                                <ul className="mt-1 space-y-0.5 pl-3">{ignored.map((t, i) => <li key={i}>“{t}”</li>)}</ul>
                            </details>
                        )}
                    </div>
                )}

                <div className="flex gap-2 border-t p-3">
                    {rows === null ? (
                        <>
                            <Button type="button" variant="outline" onClick={pasteFromClipboard} className="h-12 gap-2">
                                <ClipboardPaste className="size-4" /> Pegar
                            </Button>
                            <Button type="button" disabled={!text.trim()} onClick={read} className="h-12 flex-1 gap-2 bg-[#25a244] text-base font-semibold hover:bg-[#1e8c39]">
                                <Sparkles className="size-5" /> Leer mensaje
                            </Button>
                        </>
                    ) : (
                        <>
                            <Button type="button" variant="outline" onClick={() => setRows(null)} className="h-12 gap-2">
                                <ArrowLeft className="size-4" /> Editar
                            </Button>
                            <Button
                                type="button"
                                disabled={chosen.length === 0}
                                onClick={() => {
                                    onApply(chosen.map(({ row, product }) => ({ product, quantity: Math.min(row.quantity, product.available) })), client)
                                    setText('')
                                    close(false)
                                }}
                                className="h-12 flex-1 bg-[#4f9a1f] text-base font-semibold hover:bg-[#438a18]"
                            >
                                Agregar {chosen.length} producto(s) al pedido
                            </Button>
                        </>
                    )}
                </div>
            </DialogContent>
        </Dialog>
    )
}
