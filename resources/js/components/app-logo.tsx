type Props = {
    /** dark: sobre la barra lateral azul; light: sobre fondo blanco */
    tone?: 'dark' | 'light';
};

export default function AppLogo({ tone = 'dark' }: Props) {
    const onDark = tone === 'dark';

    return (
        <>
            <div className="flex aspect-square size-10 shrink-0 items-center justify-center overflow-hidden rounded-full bg-white p-0.5 shadow-sm ring-2 ring-white/20">
                <img src="/assets/lafaryat-logo.webp" alt="LAFARYAT" className="size-full object-contain" />
            </div>
            <div className="ml-1 grid flex-1 text-left leading-tight">
                <span className={`truncate text-sm font-bold tracking-wide ${onDark ? 'text-white' : 'text-[#004f7d]'}`}>
                    LAFARYAT
                </span>
                <span className={`truncate text-[10px] font-medium ${onDark ? 'text-[#a9dc7a]' : 'text-slate-500'}`}>
                    Gestión de almacén
                </span>
            </div>
        </>
    );
}
