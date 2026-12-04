import { Card, CardContent } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import type { SelectOption } from '@/types'

/** Comprobantes aceptados en un ingreso */
const DOC_TYPES = [
    { value: 'factura', label: 'Factura' },
    { value: 'guia', label: 'Guía' },
    { value: 'nota_credito', label: 'Nota de crédito' },
]

interface Props {
    form: {
        document_type: string
        invoice_number: string
        entry_date: string
        notes: string
    }
    setForm: React.Dispatch<React.SetStateAction<any>>
    laboratories?: SelectOption[]
    errors: Record<string, string>
}

/** Datos del ingreso. El laboratorio no se pide: sale de los productos elegidos. */
export function EntryParams({ form, setForm, errors }: Props) {
    return (
        <Card className="gap-0 rounded-lg border-[#004f7d]/10 bg-white py-0 shadow-sm">
            <CardContent className="space-y-3 p-4">
                <div className="space-y-1.5">
                    <Label className="text-xs text-slate-600">Fecha de ingreso</Label>
                    <Input
                        type="date"
                        className="h-9 text-sm"
                        value={form.entry_date}
                        onChange={(e) => setForm({ ...form, entry_date: e.target.value })}
                    />
                </div>

                <div className="space-y-1.5">
                    <Label className="text-xs text-slate-600">Comprobante</Label>
                    <div className="grid grid-cols-3 gap-1 rounded-lg border border-[#004f7d]/15 p-0.5">
                        {DOC_TYPES.map((d) => {
                            const active = form.document_type === d.value

                            return (
                                <button
                                    key={d.value}
                                    type="button"
                                    onClick={() => setForm({ ...form, document_type: active ? '' : d.value })}
                                    className={`rounded-md px-2 py-1.5 text-xs font-semibold transition-colors ${active
                                        ? 'bg-[#004f7d] text-white'
                                        : 'text-slate-600 hover:bg-[#004f7d]/8 dark:text-slate-300 dark:hover:bg-white/5'}`}
                                >
                                    {d.label}
                                </button>
                            )
                        })}
                    </div>
                    <Input
                        className="h-9 text-sm"
                        value={form.invoice_number}
                        onChange={(e) => setForm({ ...form, invoice_number: e.target.value })}
                        placeholder="Número (ej. F001-00002345)"
                    />
                    {errors.document_type && <p className="text-xs text-rose-600">{errors.document_type}</p>}
                </div>

                <div className="space-y-1.5">
                    <Label className="text-xs text-slate-600">Notas <span className="font-normal text-slate-400">(opcional)</span></Label>
                    <Textarea
                        value={form.notes}
                        onChange={(e) => setForm({ ...form, notes: e.target.value })}
                        rows={2}
                        className="resize-none text-sm"
                    />
                </div>
            </CardContent>
        </Card>
    )
}
