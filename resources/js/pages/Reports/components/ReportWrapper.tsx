import { FileText, FileSpreadsheet, Eye, Loader2 } from 'lucide-react'
import { useState } from 'react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'

interface Props {
    title: string
    description: string
    icon: React.ReactNode
    filters: React.ReactNode
    preview: React.ReactNode
    previewUrl: string
    pdfUrl: string
    excelUrl: string
    hasData: boolean
    total?: number
    onPreview: () => Promise<void>
    loading: boolean
}

export function ReportWrapper({
    title, description, icon, filters, preview,
    pdfUrl, excelUrl, hasData, total, onPreview, loading,
}: Props) {
    const [showPreview, setShowPreview] = useState(false)

    async function handlePreview() {
        await onPreview()
        setShowPreview(true)
    }

    return (
        <div className="space-y-6 animate-in fade-in-50 duration-200">
            {/* Card de Filtros y Configuración del Criterio */}
            <Card className="border-slate-200/80 gap-2 shadow-xs rounded-xl overflow-hidden bg-white">
                <CardHeader className="border-b border-slate-100 bg-slate-50/40">
                    <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center bg- gap-4">
                            <div className="bg-white rounded-lg border border-slate-200/60 shadow-xs flex items-center justify-center text-[#004f7d]">
                                {icon}
                            </div>
                            <div>
                                <CardTitle className="text-base font-semibold text-slate-900 tracking-tight">
                                    {title}
                                </CardTitle>
                                <CardDescription className="text-xs text-slate-500 mt-0.5">
                                    {description}
                                </CardDescription>
                            </div>
                        </div>
                        {hasData && total !== undefined && (
                            <Badge variant="secondary" className="text-xs bg-slate-100 text-slate-700 font-medium border border-slate-200/40 px-2.5 py-0.5 rounded-md">
                                {total} registros encontrados
                            </Badge>
                        )}
                    </div>
                </CardHeader>
                <CardContent className="space-y-2">
                    {/* Sección Dinámica de Inputs */}
                    {filters}

                    {/* Fila Inferior de Acciones */}
                    <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-slate-100">
                        <Button
                            onClick={handlePreview}
                            disabled={loading}
                            variant="default"
                            className="w-full md:w-fit gap-2 bg-[#004f7d] hover:bg-[#003f64] text-white text-xs font-medium shadow-xs transition-all duration-200 h-9 px-4 rounded-lg disabled:opacity-75"
                        >
                            {loading ? (
                                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                            ) : (
                                <Eye className="h-3.5 w-3.5" />
                            )}
                            {loading ? 'Consultando base de datos...' : 'Generar vista previa'}
                        </Button>

                        {hasData && (
                            <div className="flex items-center py-2 gap-2 w-full">
                                <Button
                                    variant="outline"
                                    className="w-1/2 gap-2 text-slate-700 border-slate-200 text-xs font-medium hover:bg-rose-50 hover:text-rose-700 hover:border-rose-200 transition-colors h-9 px-3.5 rounded-lg"
                                    onClick={() => window.location.href = pdfUrl}
                                >
                                    <FileText className="h-3.5 w-3.5 text-rose-500" />
                                    Exportar PDF
                                </Button>
                                <Button
                                    variant="outline"
                                    className="w-1/2 gap-2 text-slate-700 border-slate-200 text-xs font-medium hover:bg-emerald-50 hover:text-emerald-700 hover:border-emerald-200 transition-colors h-9 px-3.5 rounded-lg"
                                    onClick={() => window.location.href = excelUrl}
                                >
                                    <FileSpreadsheet className="h-3.5 w-3.5 text-emerald-600" />
                                    Exportar Excel
                                </Button>
                            </div>
                        )}
                    </div>
                </CardContent>
            </Card>

            {/* Ventana de Resultados de la Consulta */}
            {showPreview && (
                <Card className="border-slate-200/80 shadow-sm rounded-xl overflow-hidden bg-white animate-in slide-in-from-bottom-2 duration-300">
                    <CardHeader className=" border-b border-slate-100 p-0! px-4! flex items-center justify-between">
                        <div className="flex items-center justify-between">
                            <CardTitle className="text-xs pb-2 font-semibold tracking-wider uppercase text-slate-400">
                                Matriz de Resultados
                            </CardTitle>
                            {loading && (
                                <div className="flex items-center gap-1.5 text-xs text-slate-400">
                                    <Loader2 className="h-3 w-3 animate-spin text-[#004f7d]" />
                                    Refrescando matriz...
                                </div>
                            )}
                        </div>
                    </CardHeader>
                    <CardContent className="p-0 px-4">
                        {!hasData ? (
                            <div className="text-center py-16 text-slate-400 flex flex-col items-center justify-center gap-2">
                                <p className="text-sm font-semibold text-slate-700">Cero coincidencias</p>
                                <p className="text-xs text-slate-400 max-w-sm px-4">
                                    No se encontraron registros en el sistema que se ajusten a los filtros especificados. Intente flexibilizar los rangos o parámetros.
                                </p>
                            </div>
                        ) : (
                            <div className="w-full overflow-x-auto">
                                {preview}
                            </div>
                        )}
                    </CardContent>
                </Card>
            )}
        </div>
    )
}
