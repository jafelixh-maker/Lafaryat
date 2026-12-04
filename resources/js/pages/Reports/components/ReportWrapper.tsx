import { FileSpreadsheet, FileText, Loader2, RefreshCw } from 'lucide-react'
import { useEffect } from 'react'
import { Button } from '@/components/ui/button'

interface Props {
    title: string
    description: string
    icon?: React.ReactNode
    filters: React.ReactNode
    preview: React.ReactNode
    previewUrl?: string
    pdfUrl: string
    excelUrl: string
    hasData: boolean
    total?: number
    onPreview: () => Promise<void>
    loading: boolean
}

/**
 * Marco común de los reportes: filtros arriba, resultados debajo.
 * Al abrir el reporte se consulta automáticamente con los filtros por defecto (hoy).
 */
export function ReportWrapper({
    title, description, filters, preview,
    pdfUrl, excelUrl, hasData, total, onPreview, loading,
}: Props) {
    useEffect(() => {
        onPreview()
        // Solo al abrir el reporte
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [])

    return (
        <div className="space-y-3">
            {/* Filtros y acciones */}
            <div className="rounded-lg border border-[#004f7d]/10 bg-white p-4 shadow-[0_1px_2px_rgb(0_63_99/0.06)]">
                <div className="mb-3 flex flex-wrap items-start justify-between gap-3">
                    <div>
                        <h2 className="text-base font-semibold text-[#003a5c]">{title}</h2>
                        <p className="text-xs text-slate-500">{description}</p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                        <Button
                            onClick={() => onPreview()}
                            disabled={loading}
                            className="h-9 gap-1.5 bg-[#004f7d] px-3.5 text-xs font-semibold text-white hover:bg-[#003f64]"
                        >
                            {loading ? <Loader2 className="size-3.5 animate-spin" /> : <RefreshCw className="size-3.5" />}
                            {loading ? 'Consultando...' : 'Actualizar'}
                        </Button>
                        <Button
                            variant="outline"
                            disabled={!hasData}
                            className="h-9 gap-1.5 px-3 text-xs font-semibold"
                            onClick={() => (window.location.href = pdfUrl)}
                        >
                            <FileText className="size-3.5 text-rose-600" /> PDF
                        </Button>
                        <Button
                            variant="outline"
                            disabled={!hasData}
                            className="h-9 gap-1.5 px-3 text-xs font-semibold"
                            onClick={() => (window.location.href = excelUrl)}
                        >
                            <FileSpreadsheet className="size-3.5 text-emerald-600" /> Excel
                        </Button>
                    </div>
                </div>

                {filters}
            </div>

            {/* Resultados */}
            <div className="overflow-hidden rounded-lg border border-[#004f7d]/10 bg-white shadow-[0_1px_2px_rgb(0_63_99/0.06)]">
                <div className="flex items-center justify-between border-b border-[#004f7d]/10 px-4 py-2.5">
                    <span className="text-sm font-semibold text-[#003a5c]">Resultados</span>
                    <span className="text-xs text-slate-500">
                        {loading ? 'Cargando...' : `${total ?? 0} registros`}
                    </span>
                </div>

                {!hasData && !loading ? (
                    <div className="px-4 py-14 text-center">
                        <p className="text-sm font-medium text-slate-700">No hay registros para estos filtros</p>
                        <p className="mt-1 text-xs text-slate-500">Cambia las fechas u opciones y pulsa “Actualizar”.</p>
                    </div>
                ) : (
                    <div className={`w-full overflow-x-auto px-2 ${loading ? 'opacity-60' : ''}`}>
                        {preview}
                    </div>
                )}
            </div>
        </div>
    )
}
