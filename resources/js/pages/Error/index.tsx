import { Head, router } from '@inertiajs/react'
import { Home, ArrowLeft, RefreshCw, ShieldX, ServerCrash, FileX } from 'lucide-react'
import { Button } from '@/components/ui/button'

interface Props {
    status: number
}

const ERROR_CONFIG: Record<number, {
    icon: React.ReactNode
    title: string
    description: string
    color: string
    bgColor: string
}> = {
    403: {
        icon: <ShieldX className="h-16 w-16" />,
        title: 'Acceso denegado',
        description: 'No tienes permisos para acceder a esta página. Contacta al administrador si crees que esto es un error.',
        color: 'text-amber-600',
        bgColor: 'bg-amber-50',
    },
    404: {
        icon: <FileX className="h-16 w-16" />,
        title: 'Página no encontrada',
        description: 'La página que buscas no existe o fue eliminada. Verifica la URL o regresa al inicio.',
        color: 'text-blue-600',
        bgColor: 'bg-blue-50',
    },
    419: {
        icon: <RefreshCw className="h-16 w-16" />,
        title: 'Sesión expirada',
        description: 'Tu sesión ha expirado por inactividad. Por favor recarga la página e inicia sesión nuevamente.',
        color: 'text-orange-600',
        bgColor: 'bg-orange-50',
    },
    500: {
        icon: <ServerCrash className="h-16 w-16" />,
        title: 'Error del servidor',
        description: 'Ocurrió un error interno en el servidor. Ya estamos trabajando para solucionarlo.',
        color: 'text-red-600',
        bgColor: 'bg-red-50',
    },
    503: {
        icon: <ServerCrash className="h-16 w-16" />,
        title: 'Servicio no disponible',
        description: 'El sistema está en mantenimiento. Volveremos pronto. Gracias por tu paciencia.',
        color: 'text-purple-600',
        bgColor: 'bg-purple-50',
    },
}

const DEFAULT_ERROR = {
    icon: <ServerCrash className="h-16 w-16" />,
    title: 'Algo salió mal',
    description: 'Ocurrió un error inesperado. Por favor intenta nuevamente.',
    color: 'text-gray-600',
    bgColor: 'bg-gray-50',
}

// layout: null como propiedad estática — compatible con ESLint
const ErrorPage = ({ status }: Props) => {
    const config = ERROR_CONFIG[status] ?? DEFAULT_ERROR

    function handleGoBack() {
        if (window.history.length > 1) {
            window.history.back();
        } else {
            router.get('/');
        }
    }

    return (
        <>
            <Head title={`Error ${status} — ${config.title}`} />

            <div className="min-h-screen bg-gray-50 flex items-center justify-center p-6">
                <div className="max-w-md w-full text-center space-y-6">

                    <div className={`inline-flex items-center justify-center h-28 w-28 rounded-2xl ${config.bgColor} ${config.color} mx-auto`}>
                        {config.icon}
                    </div>

                    <p className={`text-6xl font-black ${config.color} leading-none`}>
                        {status}
                    </p>

                    <div className="space-y-2">
                        <h1 className="text-2xl font-bold text-gray-900">
                            {config.title}
                        </h1>
                        <p className="text-gray-500 leading-relaxed">
                            {config.description}
                        </p>
                    </div>

                    <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
                        <Button
                            variant="outline"
                            onClick={handleGoBack}
                            className="w-full sm:w-auto gap-2"
                        >
                            <ArrowLeft className="h-4 w-4" />
                            Volver atrás
                        </Button>
                        <Button
                            onClick={() => router.get('/')}
                            className="w-full sm:w-auto gap-2"
                        >
                            <Home className="h-4 w-4" />
                            Ir al inicio
                        </Button>
                    </div>

                    {status === 419 && (
                        <Button
                            variant="ghost"
                            onClick={() => window.location.reload()}
                            className="gap-2 text-orange-600 hover:text-orange-700"
                        >
                            <RefreshCw className="h-4 w-4" />
                            Recargar página
                        </Button>
                    )}

                    <p className="text-xs text-gray-400 pt-4">
                        Sistema de Gestión — Droguería
                    </p>
                </div>
            </div>
        </>
    )
}

// Desactiva el layout global para esta página
ErrorPage.layout = null

export default ErrorPage