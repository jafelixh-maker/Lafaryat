import { Link, usePage } from '@inertiajs/react';
import {
    ClipboardList,
    LayoutGrid,
    Package,
    ScanBarcode,
    Tag,
    Archive,
    UserCog,
    Settings,
    BarChart3,
    Wallet
} from 'lucide-react';
import AppLogo from '@/components/app-logo';
import { NavMain } from '@/components/nav-main';
import { NavUser } from '@/components/nav-user';
import {
    Sidebar,
    SidebarContent,
    SidebarFooter,
    SidebarHeader,
    SidebarMenu,
    SidebarMenuButton,
    SidebarMenuItem,
} from '@/components/ui/sidebar';
import { dashboard } from '@/routes';
import type { NavItem } from '@/types';


export function AppSidebar() {

    const { auth } = usePage().props as { auth: { user: { role?: string } | null } };
    const role = auth?.user?.role;
    const isAdmin = role === 'employee' || role === 'admin' || role === 'super_admin';

    const coreNavItems: NavItem[] = [
        ...(isAdmin ? [
            { title: 'Dashboard', href: '/', icon: LayoutGrid },
            { title: 'Categorias', href: '/categories', icon: Tag },
            { title: 'Productos', href: '/products', icon: Package },
            { title: 'Inventario', href: '/inventory', icon: Archive },
            { title: 'Historial ventas', href: '/sales', icon: ClipboardList },
        ] : []),
        { title: 'Ventas', href: '/sales/create', icon: ScanBarcode },
    ];

    const secondaryNavItems: NavItem[] = [
        ...(isAdmin ? [
            { title: 'Reportes', href: '/reports', icon: BarChart3 },
            { title: 'Usuarios', href: '/users', icon: UserCog },
            { title: 'ConfiguraciĆ³n', href: '/settings', icon: Settings },
            { title: 'Cierre de caja', href: '/cash-register', icon: Wallet },

            // { title: 'Clientes', href: '/customers', icon: Users },
            // { title: 'Proveedores', href: '/suppliers', icon: Building2 },
        ] : []),
    ];

    return (
        <Sidebar collapsible="icon" variant="inset">
            <SidebarHeader>
                <SidebarMenu>
                    <SidebarMenuItem>
                        <SidebarMenuButton size="lg" asChild>
                            <Link href={dashboard()} prefetch>
                                <AppLogo />
                            </Link>
                        </SidebarMenuButton>
                    </SidebarMenuItem>
                </SidebarMenu>
            </SidebarHeader>

            <SidebarContent>
                <NavMain items={coreNavItems} label="POS" />
                <NavMain items={secondaryNavItems} label="AdministraciĆ³n" />
            </SidebarContent>

            <SidebarFooter>
                <NavUser />
            </SidebarFooter>
        </Sidebar>
    );
}
