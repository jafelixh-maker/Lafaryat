import { usePage } from '@inertiajs/react'
import { useEffect } from 'react'
import { toast } from 'sonner'

interface FlashProps {
    [key: string]: unknown
    flash?: {
        success?: string
        error?: string
        warning?: string
        info?: string
    }
}

/**
 * Hook que lee los mensajes flash de Inertia y los muestra
 * automáticamente como toasts de Sonner.
 * Llámalo en el layout principal una sola vez.
 */
export function useFlash() {
    const { flash } = usePage<FlashProps>().props

    useEffect(() => {
        if (flash?.success) {
            toast.success(flash.success)
        }

        if (flash?.error) {
            toast.error(flash.error)
        }

        if (flash?.warning) {
            toast.warning(flash.warning)
        }

        if (flash?.info) {
            toast.info(flash.info)
        }
    }, [flash])
}
