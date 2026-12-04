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
    PackagePlus,
    PackageMinus,
    FlaskConical,
    UsersRound,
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
import type { NavItem, User } from '@/types';


export function AppSidebar() {

    const { auth } = usePage().props as {
        auth: { user: User | null }
    }
    const role = auth?.user?.role

    const isSuperAdmin = role === 'super_admin'
    const isAdmin = role === 'admin' || isSuperAdmin
    const isEmployee = role === 'employee' || isAdmin  // employee ve menos que admin

    const operationsItems: NavItem[] = [
        { title: 'Dashboard', href: '/', icon: LayoutGrid },

        ...(isEmployee ? [
            { title: 'Nueva salida', href: '/departures/create', icon: ScanBarcode },
            { title: 'Ingresos', href: '/entries', icon: PackagePlus },
            { title: 'Salidas', href: '/departures', icon: PackageMinus },
            { title: 'Movimientos', href: '/stock-movements', icon: ClipboardList },
        ] : []),
    ];

    const inventoryItems: NavItem[] = [
        ...(isAdmin ? [
            { title: 'Laboratorios', href: '/laboratories', icon: FlaskConical },
            { title: 'Clientes', href: '/clients', icon: UsersRound },
            { title: 'Categorías', href: '/categories', icon: Tag },
            { title: 'Productos', href: '/products', icon: Package },
            { title: 'Lotes', href: '/batches', icon: Archive },
        ] : []),
    ];

    const administrationItems: NavItem[] = [
        ...(isAdmin ? [
            { title: 'Reportes', href: '/reports', icon: BarChart3 },
            { title: 'Usuarios', href: '/users', icon: UserCog },
        ] : []),

        ...(isSuperAdmin ? [
            { title: 'Configuración', href: '/settings', icon: Settings },
        ] : []),
    ];

    return (
        <Sidebar collapsible="icon" variant="sidebar" className="border-r-0 [&>[data-sidebar=sidebar]]:bg-gradient-to-b [&>[data-sidebar=sidebar]]:from-[#004f7d] [&>[data-sidebar=sidebar]]:to-[#00304d]">
            <SidebarHeader className="border-b border-white/10 px-3 py-4">
                <SidebarMenu>
                    <SidebarMenuItem>
                        <SidebarMenuButton size="lg" asChild className="h-12 hover:bg-white/10 hover:text-white">
                            <Link href={dashboard()} prefetch>
                                <AppLogo />
                            </Link>
                        </SidebarMenuButton>
                    </SidebarMenuItem>
                </SidebarMenu>
            </SidebarHeader>

            <SidebarContent>
                <NavMain items={operationsItems} label="Operaciones" />
                <NavMain items={inventoryItems} label="Inventario" />
                <NavMain items={administrationItems} label="Administración" />
            </SidebarContent>

            <SidebarFooter>
                <NavUser />
            </SidebarFooter>
        </Sidebar>
    );
}
