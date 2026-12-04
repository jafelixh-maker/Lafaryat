import { Breadcrumbs } from '@/components/breadcrumbs';
import { SidebarTrigger } from '@/components/ui/sidebar';
import type { BreadcrumbItem as BreadcrumbItemType } from '@/types';

export function AppSidebarHeader({
    breadcrumbs = [],
}: {
    breadcrumbs?: BreadcrumbItemType[];
}) {
    return (
        <header className="z-30 flex h-14 shrink-0 items-center gap-2 border-b border-[#004f7d]/10 bg-white px-5 shadow-[0_1px_3px_rgb(0_63_99/0.06)] md:px-6">
            <div className="flex items-center gap-2">
                <SidebarTrigger className="-ml-1 text-[#004f7d] hover:bg-[#004f7d]/8" />
                <Breadcrumbs breadcrumbs={breadcrumbs} />
            </div>
        </header>
    );
}
