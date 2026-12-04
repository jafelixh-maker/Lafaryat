import { Badge } from '@/components/ui/badge'
import { cn } from '@/lib/utils'

interface StatusBadgeProps {
    status: string
    className?: string
}

const statusConfig: Record<string, { label: string; className: string }> = {
    // Ingresos / Salidas
    draft: { label: 'Borrador', className: 'bg-yellow-100 text-yellow-800 border-yellow-200' },
    confirmed: { label: 'Confirmado', className: 'bg-green-100 text-green-800 border-green-200' },
    cancelled: { label: 'Anulado', className: 'bg-red-100 text-red-800 border-red-200' },

    // Lotes
    active: { label: 'Activo', className: 'bg-green-100 text-green-800 border-green-200' },
    expired: { label: 'Vencido', className: 'bg-red-100 text-red-800 border-red-200' },
    depleted: { label: 'Agotado', className: 'bg-gray-100 text-gray-700 border-gray-200' },
    recalled: { label: 'Retirado', className: 'bg-orange-100 text-orange-800 border-orange-200' },

    // Movimientos
    entry: { label: 'Ingreso', className: 'bg-blue-100 text-blue-800 border-blue-200' },
    exit: { label: 'Salida', className: 'bg-purple-100 text-purple-800 border-purple-200' },
    transfer: { label: 'Transferencia', className: 'bg-cyan-100 text-cyan-800 border-cyan-200' },
    loss: { label: 'Merma', className: 'bg-orange-100 text-orange-800 border-orange-200' },
    adjustment: { label: 'Ajuste', className: 'bg-gray-100 text-gray-700 border-gray-200' },
}

export function StatusBadge({ status, className }: StatusBadgeProps) {
    const config = statusConfig[status] ?? { label: status, className: 'bg-gray-100 text-gray-700' }

    return (
        <Badge
            variant="outline"
            className={cn('font-medium text-xs', config.className, className)}
        >
            {config.label}
        </Badge>
    )
}