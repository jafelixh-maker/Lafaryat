import { createInertiaApp } from '@inertiajs/react';
import { Toaster } from '@/components/ui/sonner';
import { TooltipProvider } from '@/components/ui/tooltip';
import { initializeTheme } from '@/hooks/use-appearance';
import AppLayout from '@/layouts/app-layout';
import AuthLayout from '@/layouts/auth-layout';
import SettingsLayout from '@/layouts/settings/layout';

const appName = import.meta.env.VITE_APP_NAME || 'Laravel';

createInertiaApp({
    title: (title) => (title ? `${title} - ${appName}` : appName),
    layout: (name) => {
        // Normalizamos a minúsculas por si acaso
        const pageName = name.toLowerCase();

        switch (true) {
            case pageName === 'welcome':
                return null;
            case pageName.startsWith('error/'):
                return null;
            case pageName === 'auth/login': // ← EXCLUSIÓN: Si es el login, no le pongas Layout automático
                return null;
            case pageName.startsWith('auth/'):
                return AuthLayout;
            case pageName.startsWith('settings/'):
                return [AppLayout, SettingsLayout];
            default:
                return AppLayout;
        }
    },
    strictMode: true,
    withApp(app) {
        return (
            <TooltipProvider delayDuration={0}>
                {app}
                {/* Un solo contenedor de avisos para toda la app (antes había dos y cada aviso salía duplicado) */}
                <Toaster richColors position="top-right" />
            </TooltipProvider>
        );
    },
    progress: {
        color: '#4B5563',
    },
});

initializeTheme();