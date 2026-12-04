import { Link, usePage } from '@inertiajs/react';
import {
    ArrowDownToLine,
    ArrowUpFromLine,
    Boxes,
    ClipboardList,
    FileSpreadsheet,
    Building2,
    FileBarChart,
    History,
    Home,
    Layers,
    PackageCheck,
    Pill,
    Send,
    ShieldCheck,
    Tags,
    Users,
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
import { useCan } from '@/hooks/use-can';
import { dashboard } from '@/routes';
import type { NavItem, User } from '@/types';

type Item = NavItem & { permission?: string };

// Cada opción se muestra solo si el perfil del usuario tiene ese módulo
const OPERATIONS: Item[] = [
    { title: 'Inicio', href: '/', icon: Home },
    { title: 'Pedidos', href: '/orders', icon: ClipboardList, permission: 'orders.view' },
    { title: 'Nueva salida', href: '/departures/create', icon: Send, permission: 'departures.create' },
    { title: 'Salidas', href: '/departures', icon: ArrowUpFromLine, permission: 'departures.view' },
    { title: 'Atender pedidos', href: '/departures/orders', icon: PackageCheck, permission: 'order_processing.view' },
    { title: 'Ingresos', href: '/entries', icon: ArrowDownToLine, permission: 'entries.view' },
    { title: 'Movimientos', href: '/stock-movements', icon: History, permission: 'stock_movements.view' },
    { title: 'Importar inventario', href: '/inventory/import', icon: FileSpreadsheet, permission: 'inventory.import' },
];

const INVENTORY: Item[] = [
    { title: 'Clientes', href: '/clients', icon: Building2, permission: 'clients.view' },
    { title: 'Productos', href: '/products', icon: Pill, permission: 'products.view' },
    { title: 'Lotes', href: '/batches', icon: Boxes, permission: 'batches.view' },
    { title: 'Categorías', href: '/categories', icon: Tags, permission: 'categories.view' },
    { title: 'Laboratorios', href: '/laboratories', icon: Layers, permission: 'laboratories.view' },
];

const ADMINISTRATION: Item[] = [
    { title: 'Reportes', href: '/reports', icon: FileBarChart, permission: 'reports.view' },
    { title: 'Usuarios', href: '/users', icon: Users, permission: 'users.view' },
];

/** Todas las opciones del menú (las usa también la búsqueda rápida) */
export const NAV_ITEMS: Item[] = [...OPERATIONS, ...INVENTORY, ...ADMINISTRATION];

export function AppSidebar() {
    const { auth } = usePage().props as { auth: { user: User | null } };
    const can = useCan();
    const isSuperAdmin = auth?.user?.role === 'super_admin';

    const visible = (items: Item[]) => items.filter((item) => !item.permission || can(item.permission));

    const administration = [
        ...visible(ADMINISTRATION),
        ...(isSuperAdmin ? [{ title: 'Perfiles', href: '/roles', icon: ShieldCheck }] : []),
    ];

    return (
        <Sidebar collapsible="icon" variant="sidebar" className="border-r-0 [&>[data-sidebar=sidebar]]:bg-gradient-to-b [&>[data-sidebar=sidebar]]:from-[#004f7d] [&>[data-sidebar=sidebar]]:to-[#00304d] dark:[&>[data-sidebar=sidebar]]:from-[#0b1d2b] dark:[&>[data-sidebar=sidebar]]:to-[#07131c]">
            <SidebarHeader className="border-b border-white/10 px-2 py-2">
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
                <NavMain items={visible(OPERATIONS)} label="Operaciones" />
                <NavMain items={visible(INVENTORY)} label="Inventario" />
                <NavMain items={administration} label="Administración" />
            </SidebarContent>

            <SidebarFooter>
                <NavUser />
            </SidebarFooter>
        </Sidebar>
    );
}
