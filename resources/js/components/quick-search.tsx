import { router } from '@inertiajs/react';
import { ArrowRight, CornerDownLeft, Search } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { NAV_ITEMS } from '@/components/app-sidebar';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';
import { useCan } from '@/hooks/use-can';

interface Hit {
    id: number;
    code: string | null;
    name: string;
    laboratory: string | null;
    stock: number;
    available: number;
    lots: number;
    next_lot: string | null;
    next_expiration: string | null;
}

type Option = { kind: 'product'; hit: Hit } | { kind: 'page'; title: string; href: string; icon?: React.ElementType | null };

const normalize = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

function expiry(date: string | null): { text: string; tone: string } {
    if (!date) {
        return { text: 'sin fecha', tone: 'text-slate-500' };
    }

    const days = Math.round((new Date(`${date}T00:00:00`).getTime() - new Date().setHours(0, 0, 0, 0)) / 86_400_000);
    const text = new Date(`${date}T00:00:00`).toLocaleDateString('es-PE', { month: 'short', year: 'numeric' });

    if (days < 0) {
        return { text: `vencido (${text})`, tone: 'text-red-600 dark:text-red-400' };
    }

    return days <= 90
        ? { text: `${text} · ${days} días`, tone: 'text-amber-600 dark:text-amber-400' }
        : { text, tone: 'text-emerald-700 dark:text-emerald-400' };
}

/**
 * Búsqueda rápida (Ctrl + K): consulta el stock disponible de cualquier producto
 * y salta a cualquier módulo sin salir de la pantalla actual.
 */
export function QuickSearch() {
    const can = useCan();
    const canProducts = can('products.view') || can('orders.view') || can('batches.view');
    const [open, setOpen] = useState(false);
    const [query, setQuery] = useState('');
    const [hits, setHits] = useState<Hit[]>([]);
    const [loading, setLoading] = useState(false);
    const [active, setActive] = useState(0);
    const list = useRef<HTMLDivElement>(null);

    useEffect(() => {
        const onKey = (e: KeyboardEvent) => {
            if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
                e.preventDefault();
                setOpen((o) => !o);
            }
        };

        window.addEventListener('keydown', onKey);

        return () => window.removeEventListener('keydown', onKey);
    }, []);

    useEffect(() => {
        const term = query.trim();

        if (!canProducts || term.length < 2) {
            setHits([]);

            return;
        }

        const controller = new AbortController();
        const timer = setTimeout(() => {
            setLoading(true);
            fetch(`/quick-search?q=${encodeURIComponent(term)}`, {
                headers: { Accept: 'application/json' },
                signal: controller.signal,
            })
                .then((r) => (r.ok ? r.json() : []))
                .then((data: Hit[]) => setHits(data))
                .catch(() => {})
                .finally(() => setLoading(false));
        }, 180);

        return () => {
            clearTimeout(timer);
            controller.abort();
        };
    }, [query, canProducts]);

    const pages = useMemo(() => {
        const q = normalize(query.trim());

        return NAV_ITEMS
            .filter((item) => !item.permission || can(item.permission))
            .filter((item) => (q ? normalize(item.title).includes(q) : true))
            .slice(0, q ? 4 : 6);
    }, [query, can]);

    const options: Option[] = [
        ...hits.map((hit) => ({ kind: 'product' as const, hit })),
        ...pages.map((p) => ({ kind: 'page' as const, title: p.title, href: String(p.href), icon: p.icon })),
    ];

    useEffect(() => setActive(0), [query, hits.length]);

    useEffect(() => {
        list.current?.querySelector(`[data-index="${active}"]`)?.scrollIntoView({ block: 'nearest' });
    }, [active]);

    const go = (option: Option | undefined) => {
        if (!option) {
            return;
        }

        setOpen(false);
        setQuery('');

        if (option.kind === 'page') {
            router.visit(option.href);

            return;
        }

        const code = option.hit.code ?? option.hit.name;

        if (can('products.view')) {
            router.visit(`/products?search=${encodeURIComponent(code)}`);
        } else if (can('orders.view')) {
            router.visit(`/orders?q=${encodeURIComponent(code)}`);
        } else {
            router.visit(`/batches?search=${encodeURIComponent(option.hit.name)}`);
        }
    };

    const onKeyDown = (e: React.KeyboardEvent) => {
        if (e.key === 'ArrowDown') {
            e.preventDefault();
            setActive((a) => Math.min(a + 1, options.length - 1));
        } else if (e.key === 'ArrowUp') {
            e.preventDefault();
            setActive((a) => Math.max(a - 1, 0));
        } else if (e.key === 'Enter') {
            e.preventDefault();
            go(options[active]);
        }
    };

    return (
        <>
            <button
                type="button"
                onClick={() => setOpen(true)}
                className="group flex h-8 items-center gap-2 rounded-md border border-[#004f7d]/15 bg-[#004f7d]/[0.03] px-2.5 text-xs font-medium text-slate-500 transition-colors hover:border-[#004f7d]/30 hover:text-[#004f7d] md:w-64 dark:border-[#2a4256] dark:bg-white/[0.03] dark:text-[#8fa3b5] dark:hover:text-white"
            >
                <Search className="size-3.5" />
                <span className="hidden md:inline">Buscar stock o módulo…</span>
                <kbd className="ml-auto hidden rounded border border-current/20 px-1.5 font-sans text-[10px] md:inline">Ctrl K</kbd>
            </button>

            <Dialog open={open} onOpenChange={(o) => { setOpen(o); if (!o) setQuery(''); }}>
                <DialogContent className="top-[12%] translate-y-0 gap-0 overflow-hidden p-0 sm:max-w-xl [&>button]:hidden">
                    <DialogTitle className="sr-only">Búsqueda rápida</DialogTitle>
                    <div className="flex items-center gap-3 border-b px-4">
                        <Search className="size-5 shrink-0 text-[#004f7d] dark:text-[#6cb8e6]" />
                        <input
                            autoFocus
                            value={query}
                            onChange={(e) => setQuery(e.target.value)}
                            onKeyDown={onKeyDown}
                            placeholder={canProducts ? 'Producto, código o módulo…' : 'Ir a un módulo…'}
                            className="h-14 flex-1 bg-transparent text-base outline-none placeholder:text-slate-400"
                        />
                        {loading && <span className="size-4 animate-spin rounded-full border-2 border-[#004f7d]/20 border-t-[#004f7d]" />}
                    </div>

                    <div ref={list} className="max-h-[60vh] overflow-y-auto p-2">
                        {hits.length > 0 && <p className="px-2 pb-1 pt-2 text-[11px] font-bold uppercase tracking-wider text-slate-400">Stock</p>}
                        {hits.map((hit, i) => {
                            const exp = expiry(hit.next_expiration);
                            const tone = hit.available <= 0
                                ? 'bg-red-100 text-red-700 dark:bg-red-500/15 dark:text-red-300'
                                : hit.available < 20
                                    ? 'bg-amber-100 text-amber-800 dark:bg-amber-500/15 dark:text-amber-300'
                                    : 'bg-emerald-100 text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-300';

                            return (
                                <button
                                    key={hit.id}
                                    data-index={i}
                                    type="button"
                                    onMouseEnter={() => setActive(i)}
                                    onClick={() => go({ kind: 'product', hit })}
                                    className={`flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left ${active === i ? 'bg-[#004f7d]/8 dark:bg-white/8' : ''}`}
                                >
                                    <div className="min-w-0 flex-1">
                                        <p className="truncate text-sm font-semibold text-slate-800 dark:text-slate-100">{hit.name}</p>
                                        <p className="truncate text-xs text-slate-500 dark:text-slate-400">
                                            {hit.code && <span className="font-medium">{hit.code}</span>}
                                            {hit.laboratory && <> · {hit.laboratory}</>}
                                        </p>
                                        {hit.lots > 0 && (
                                            <p className="text-xs text-slate-500 dark:text-slate-400">
                                                {hit.lots} lote{hit.lots === 1 ? '' : 's'} · próximo {hit.next_lot}: <span className={`font-medium ${exp.tone}`}>{exp.text}</span>
                                            </p>
                                        )}
                                    </div>
                                    <div className="text-right">
                                        <span className={`inline-block rounded-full px-2.5 py-0.5 text-sm font-bold ${tone}`}>
                                            {hit.available.toLocaleString('es-PE')}
                                        </span>
                                        <p className="mt-0.5 text-[11px] text-slate-400">
                                            {hit.available === hit.stock ? 'disponibles' : `de ${hit.stock.toLocaleString('es-PE')} (separados)`}
                                        </p>
                                    </div>
                                </button>
                            );
                        })}

                        {canProducts && query.trim().length >= 2 && !loading && hits.length === 0 && (
                            <p className="px-3 py-4 text-center text-sm text-slate-500">No hay productos con "{query.trim()}".</p>
                        )}

                        {pages.length > 0 && <p className="px-2 pb-1 pt-3 text-[11px] font-bold uppercase tracking-wider text-slate-400">Ir a</p>}
                        {pages.map((page, j) => {
                            const i = hits.length + j;
                            const Icon = page.icon;

                            return (
                                <button
                                    key={String(page.href)}
                                    data-index={i}
                                    type="button"
                                    onMouseEnter={() => setActive(i)}
                                    onClick={() => go({ kind: 'page', title: page.title, href: String(page.href) })}
                                    className={`flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left text-sm font-medium text-slate-700 dark:text-slate-200 ${active === i ? 'bg-[#004f7d]/8 dark:bg-white/8' : ''}`}
                                >
                                    {Icon && <Icon className="size-4 text-[#004f7d] dark:text-[#6cb8e6]" />}
                                    {page.title}
                                    <ArrowRight className="ml-auto size-3.5 text-slate-400" />
                                </button>
                            );
                        })}
                    </div>

                    <div className="flex items-center gap-4 border-t bg-slate-50 px-4 py-2 text-[11px] text-slate-500 dark:bg-white/[0.03] dark:text-slate-400">
                        <span>↑ ↓ para moverte</span>
                        <span className="flex items-center gap-1"><CornerDownLeft className="size-3" /> abrir</span>
                        <span>Esc cerrar</span>
                    </div>
                </DialogContent>
            </Dialog>
        </>
    );
}
