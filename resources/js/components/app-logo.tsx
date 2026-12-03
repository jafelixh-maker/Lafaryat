export default function AppLogo() {
    return (
        <>
            <div className="flex aspect-square size-10 items-center justify-center overflow-hidden rounded-full bg-white ring-1 ring-[#004f7d]/15">
                <img src="/assets/lafaryat-logo.webp" alt="LAFARYAT" className="size-10 object-cover" />
            </div>
            <div className="ml-1 grid flex-1 text-left">
                <span className="truncate text-sm font-bold tracking-wide text-[#004f7d]">LAFARYAT</span>
                <span className="truncate text-[10px] font-medium text-slate-400">Gestión farmacéutica</span>
            </div>
        </>
    );
}
