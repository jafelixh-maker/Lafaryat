import { Head, router, usePage } from '@inertiajs/react'
import { AlertTriangle, CheckCircle2, FileSpreadsheet, Upload } from 'lucide-react'
import { useRef, useState } from 'react'
import { Button } from '@/components/ui/button'

interface Report {
    rows: number
    laboratories: { name: string; ruc: string | null; products: number }[]
    labs_created: number
    products_created: number
    products_moved: number
    lots_created: number
    lots_adjusted: number
    lots_zeroed: number
    units: number
    no_date: number
    no_lot: number
    entries: string[]
    skipped: { code: string; name: string; lot: string; quantity: number }[]
    untouched: { code: string; name: string; stock: number }[]
    dry_run: boolean
}

const fmt = (n: number) => n.toLocaleString('es-PE')

/** Toma de inventario: sube el Excel, revisa lo que cambiará y recién ahí se aplica */
export default function InventoryImport({ report }: { report: Report | null }) {
    const { errors } = usePage().props as unknown as { errors: Record<string, string> }
    const [file, setFile] = useState<File | null>(null)
    const [busy, setBusy] = useState(false)
    const input = useRef<HTMLInputElement>(null)

    const send = (apply: boolean) => {
        if (!file) {
            return
        }

        router.post('/inventory/import', { file, apply: apply ? 1 : 0 }, {
            forceFormData: true,
            preserveState: true,
            preserveScroll: true,
            onStart: () => setBusy(true),
            onFinish: () => setBusy(false),
            onSuccess: () => {
                if (apply) {
                    setFile(null)
                }
            },
        })
    }

    const applied = report && !report.dry_run

    return (
        <>
            <Head title="Importar inventario" />
            <div className="lafaryat-page">
                <div className="lafaryat-page-header">
                    <div>
                        <h1>Importar inventario</h1>
                        <p>Sube el Excel "stock x laboratorio". El stock de cada lote queda igual al del Excel; el historial de salidas se mantiene.</p>
                    </div>
                </div>

                <div className="rounded-2xl border border-dashed border-[#004f7d]/30 bg-white p-6 dark:border-white/15 dark:bg-[#13222f]">
                    <div className="flex flex-col items-center gap-4 text-center sm:flex-row sm:text-left">
                        <div className="flex size-14 shrink-0 items-center justify-center rounded-2xl bg-[#004f7d]/10 text-[#004f7d] dark:bg-[#52b69a]/15 dark:text-[#99d98c]">
                            <FileSpreadsheet className="size-7" />
                        </div>
                        <div className="flex-1">
                            <p className="text-base font-semibold text-slate-800 dark:text-slate-100">
                                {file ? file.name : 'Ningún archivo seleccionado'}
                            </p>
                            <p className="text-sm text-slate-500 dark:text-slate-400">
                                Columnas: proveedor, producto, detalle, vence, Lote, saldos. Primero verás un resumen; nada se guarda hasta que pulses "Aplicar".
                            </p>
                            {errors?.file && <p className="mt-1 text-sm font-medium text-red-600">{errors.file}</p>}
                        </div>
                        <input
                            ref={input}
                            type="file"
                            accept=".xlsx,.xls"
                            className="hidden"
                            onChange={(e) => setFile(e.target.files?.[0] ?? null)}
                        />
                        <div className="flex gap-2">
                            <Button variant="outline" onClick={() => input.current?.click()} disabled={busy}>
                                <Upload className="mr-2 size-4" /> Elegir Excel
                            </Button>
                            <Button onClick={() => send(false)} disabled={!file || busy}>
                                {busy ? 'Procesando…' : 'Revisar'}
                            </Button>
                        </div>
                    </div>
                </div>

                {report && (
                    <div className="space-y-4">
                        <div className={`flex items-start gap-3 rounded-xl border p-4 ${applied
                            ? 'border-emerald-300 bg-emerald-50 text-emerald-900 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-200'
                            : 'border-amber-300 bg-amber-50 text-amber-900 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-200'}`}>
                            {applied ? <CheckCircle2 className="mt-0.5 size-5 shrink-0" /> : <AlertTriangle className="mt-0.5 size-5 shrink-0" />}
                            <div className="flex-1 text-sm">
                                {applied ? (
                                    <p className="font-semibold">Inventario aplicado. {report.entries.length > 0 && `Ingresos generados: ${report.entries.join(', ')}.`}</p>
                                ) : (
                                    <>
                                        <p className="font-semibold">Vista previa: todavía no se guardó nada.</p>
                                        <p>Revisa los números y, si todo está bien, aplica el inventario con el mismo archivo.</p>
                                    </>
                                )}
                            </div>
                            {!applied && file && (
                                <Button onClick={() => send(true)} disabled={busy}>
                                    {busy ? 'Aplicando…' : 'Aplicar inventario'}
                                </Button>
                            )}
                        </div>

                        <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
                            <Stat label="Unidades en stock" value={report.units} strong />
                            <Stat label="Lotes nuevos" value={report.lots_created} />
                            <Stat label="Lotes ajustados" value={report.lots_adjusted} />
                            <Stat label="Lotes llevados a 0" value={report.lots_zeroed} />
                            <Stat label="Productos nuevos" value={report.products_created} />
                            <Stat label="Cambian de laboratorio" value={report.products_moved} />
                            <Stat label="Lotes sin vencimiento" value={report.no_date} />
                            <Stat label="Filas sin lote (S/L)" value={report.no_lot} />
                        </div>

                        <div className="grid gap-4 lg:grid-cols-2">
                            <Panel title={`Laboratorios (${report.laboratories.length}, ${report.labs_created} nuevos)`}>
                                {report.laboratories.map((l) => (
                                    <Row key={l.name} left={l.name} sub={l.ruc ? `RUC ${l.ruc}` : 'RUC pendiente'} right={`${l.products} prod.`} />
                                ))}
                            </Panel>

                            <Panel title={`Lotes omitidos: saldo 0 o negativo (${report.skipped.length})`}>
                                {report.skipped.length === 0 && <p className="p-3 text-sm text-slate-500">Ninguno.</p>}
                                {report.skipped.map((s) => (
                                    <Row key={`${s.code}-${s.lot}`} left={s.name} sub={`${s.code} · Lote ${s.lot}`} right={fmt(s.quantity)} warn />
                                ))}
                            </Panel>
                        </div>

                        {report.untouched.length > 0 && (
                            <Panel title={`Con stock en el sistema pero no en el Excel (${report.untouched.length}): no se tocaron`}>
                                {report.untouched.map((p) => (
                                    <Row key={p.code ?? p.name} left={p.name} sub={p.code} right={`${fmt(p.stock)} und.`} />
                                ))}
                            </Panel>
                        )}
                    </div>
                )}
            </div>
        </>
    )
}

function Stat({ label, value, strong }: { label: string; value: number; strong?: boolean }) {
    return (
        <div className={`rounded-xl border p-4 ${strong
            ? 'border-[#004f7d] bg-[#004f7d] text-white'
            : 'border-[#004f7d]/15 bg-white dark:border-white/10 dark:bg-[#13222f]'}`}>
            <p className={`text-2xl font-bold ${strong ? '' : 'text-slate-800 dark:text-slate-100'}`}>{fmt(value)}</p>
            <p className={`text-xs font-medium ${strong ? 'text-white/80' : 'text-slate-500 dark:text-slate-400'}`}>{label}</p>
        </div>
    )
}

function Panel({ title, children }: { title: string; children: React.ReactNode }) {
    return (
        <div className="overflow-hidden rounded-xl border border-[#004f7d]/15 bg-white dark:border-white/10 dark:bg-[#13222f]">
            <p className="border-b border-[#004f7d]/10 bg-[#004f7d]/5 px-4 py-2.5 text-sm font-semibold text-[#004f7d] dark:border-white/10 dark:bg-white/5 dark:text-[#99d98c]">{title}</p>
            <div className="max-h-80 divide-y divide-slate-100 overflow-y-auto dark:divide-white/5">{children}</div>
        </div>
    )
}

function Row({ left, sub, right, warn }: { left: string; sub?: string | null; right: string; warn?: boolean }) {
    return (
        <div className="flex items-center justify-between gap-3 px-4 py-2">
            <div className="min-w-0">
                <p className="truncate text-sm font-medium text-slate-800 dark:text-slate-100">{left}</p>
                {sub && <p className="text-xs text-slate-500 dark:text-slate-400">{sub}</p>}
            </div>
            <span className={`shrink-0 text-sm font-semibold ${warn ? 'text-red-600 dark:text-red-400' : 'text-slate-600 dark:text-slate-300'}`}>{right}</span>
        </div>
    )
}
