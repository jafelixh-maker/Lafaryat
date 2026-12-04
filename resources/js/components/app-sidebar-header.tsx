import { Moon, Sun } from 'lucide-react';
import { Breadcrumbs } from '@/components/breadcrumbs';
import { QuickSearch } from '@/components/quick-search';
import { SidebarTrigger } from '@/components/ui/sidebar';
import { useAppearance } from '@/hooks/use-appearance';
import type { BreadcrumbItem as BreadcrumbItemType } from '@/types';

export function AppSidebarHeader({
    breadcrumbs = [],
}: {
    breadcrumbs?: BreadcrumbItemType[];
}) {
    const { resolvedAppearance, updateAppearance } = useAppearance();
    const isDark = resolvedAppearance === 'dark';

    return (
        <header className="z-30 flex h-12 shrink-0 items-center justify-between gap-2 border-b border-[#004f7d]/10 bg-white px-4 md:px-5 dark:border-[#24384a] dark:bg-[#13222f]">
            <div className="flex items-center gap-2">
                <SidebarTrigger className="-ml-1 text-[#004f7d] hover:bg-[#004f7d]/8 dark:text-[#6cb8e6]" />
                <Breadcrumbs breadcrumbs={breadcrumbs} />
            </div>

            <div className="flex items-center gap-2">
            <QuickSearch />

            {/* Cambio rápido entre tema claro y oscuro */}
            <button
                type="button"
                onClick={() => updateAppearance(isDark ? 'light' : 'dark')}
                title={isDark ? 'Cambiar a tema claro' : 'Cambiar a tema oscuro'}
                className="flex h-8 items-center gap-1.5 rounded-md border border-[#004f7d]/15 px-2.5 text-xs font-medium text-[#004f7d] transition-colors hover:bg-[#004f7d]/8 dark:border-[#2a4256] dark:text-[#b9c7d4] dark:hover:bg-white/5"
            >
                {isDark ? <Sun className="size-3.5" /> : <Moon className="size-3.5" />}
                <span className="hidden sm:inline">{isDark ? 'Claro' : 'Oscuro'}</span>
            </button>
            </div>
        </header>
    );
}
