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

    // function buildUrl(base: string): string {
    //     return base
    // }

    return (
        <div className="space-y-4">
            {/* Filtros */}
            <Card>
                <CardHeader className="pb-3">
                    <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                            {icon}
                            <div>
                                <CardTitle className="text-base">{title}</CardTitle>
                                <CardDescription className="text-xs mt-0.5">
                                    {description}
                                </CardDescription>
                            </div>
                        </div>
                        {hasData && total !== undefined && (
                            <Badge variant="secondary" className="text-xs">
                                {total} registros
                            </Badge>
                        )}
                    </div>
                </CardHeader>
                <CardContent className="space-y-4">
                    {/* Filtros */}
                    {filters}

                    {/* Botones de acción */}
                    <div className="flex flex-wrap items-center gap-3 pt-2 border-t">
                        <Button
                            onClick={handlePreview}
                            disabled={loading}
                            variant="default"
                            className="gap-2"
                        >
                            {loading ? (
                                <Loader2 className="h-4 w-4 animate-spin" />
                            ) : (
                                <Eye className="h-4 w-4" />
                            )}
                            {loading ? 'Cargando...' : 'Vista previa'}
                        </Button>

                        {hasData && (
                            <>
                                <Button
                                    variant="outline"
                                    className="gap-2"
                                    onClick={() => window.location.href = pdfUrl}
                                >
                                    <FileText className="h-4 w-4 text-red-600" />
                                    Exportar PDF
                                </Button>
                                <Button
                                    variant="outline"
                                    className="gap-2"
                                    onClick={() => window.location.href = excelUrl}
                                >
                                    <FileSpreadsheet className="h-4 w-4 text-green-600" />
                                    Exportar Excel
                                </Button>
                            </>
                        )}
                    </div>
                </CardContent>
            </Card>

            {/* Vista previa */}
            {showPreview && (
                <Card>
                    <CardHeader className="pb-3">
                        <CardTitle className="text-sm font-medium text-gray-700">
                            Vista previa
                        </CardTitle>
                    </CardHeader>
                    <CardContent>
                        {!hasData ? (
                            <div className="text-center py-12 text-gray-400">
                                <p className="text-sm">No hay datos con los filtros seleccionados</p>
                            </div>
                        ) : (
                            <div className="overflow-x-auto">
                                {preview}
                            </div>
                        )}
                    </CardContent>
                </Card>
            )}
        </div>
    )
}
