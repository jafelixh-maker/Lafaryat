import { Link } from '@inertiajs/react';
import {
    SidebarGroup,
    SidebarGroupLabel,
    SidebarMenu,
    SidebarMenuButton,
    SidebarMenuItem,
} from '@/components/ui/sidebar';
import { useCurrentUrl } from '@/hooks/use-current-url';
import type { NavItem } from '@/types';

interface NavMainProps {
    items: NavItem[];
    label?: string; // TÃ­tulo opcional para el grupo
}

export function NavMain({ items = [], label }: NavMainProps) {
    const { isCurrentUrl } = useCurrentUrl();

    if (items.length === 0) {
        return null;
    }

    return (
        <SidebarGroup className="px-3 py-2">
            {label && <SidebarGroupLabel className="px-2 text-[10px] font-semibold uppercase tracking-[0.16em] text-[#a9dc7a]/80">{label}</SidebarGroupLabel>}
            <SidebarMenu>
                {items.map((item) => (
                    <SidebarMenuItem key={item.title}>
                        <SidebarMenuButton
                            asChild
                            isActive={isCurrentUrl(item.href)}
                            tooltip={{ children: item.title }}
                            className="h-9 rounded-lg px-3 text-white/75 transition-colors hover:bg-white/10 hover:text-white data-[active=true]:bg-white data-[active=true]:font-semibold data-[active=true]:text-[#004f7d] data-[active=true]:shadow-md [&[data-active=true]>svg]:text-[#4f9a1f]"
                        >
                            <Link href={item.href} prefetch>
                                {item.icon && <item.icon />}
                                <span className="text-xs">{item.title}</span>
                            </Link>
                        </SidebarMenuButton>
                    </SidebarMenuItem>
                ))}
            </SidebarMenu>
        </SidebarGroup>
    );
}
