import { Link, usePage } from '@inertiajs/react';
import { dashboard } from '@/routes';
import type { AuthLayoutProps } from '@/types';

export default function AuthSplitLayout({
    children,
    title,
    description,
}: AuthLayoutProps) {
    const { name } = usePage().props;

    return (
        <div className="relative grid h-dvh flex-col items-center justify-center px-8 sm:px-0 lg:max-w-none lg:grid-cols-2 lg:px-0">
            <div className="relative hidden h-full flex-col overflow-hidden bg-[#004f7d] p-10 text-white lg:flex">
                <div className="absolute inset-0 bg-cover bg-center" style={{ backgroundImage: "url('/assets/lafaryat-pattern.webp')" }} />
                <div className="absolute inset-0 bg-[#004f7d]/15" />
                <Link
                    href={dashboard()}
                    className="relative z-20 flex items-center text-lg font-medium"
                >
                    <img src="/assets/lafaryat-logo.webp" alt="LAFARYAT" className="mr-3 size-10 rounded-full object-cover" />
                    {name || 'LAFARYAT'}
                </Link>
            </div>
            <div className="w-full lg:p-8">
                <div className="mx-auto flex w-full flex-col justify-center space-y-6 sm:w-[350px]">
                    <Link
                        href={dashboard()}
                        className="relative z-20 flex items-center justify-center lg:hidden"
                    >
                        <img src="/assets/lafaryat-logo.webp" alt="LAFARYAT" className="size-16 rounded-full object-cover" />
                    </Link>
                    <div className="flex flex-col items-start gap-2 text-left sm:items-center sm:text-center">
                        <h1 className="text-xl font-semibold text-[#004f7d]">{title}</h1>
                        <p className="text-sm text-balance text-muted-foreground">
                            {description}
                        </p>
                    </div>
                    {children}
                </div>
            </div>
        </div>
    );
}
