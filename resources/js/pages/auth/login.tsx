"use client"

import { Form, Head } from '@inertiajs/react'
import { LockKeyhole, UserRound } from 'lucide-react'
import InputError from '@/components/input-error'
import PasswordInput from '@/components/password-input'
import TextLink from '@/components/text-link'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Spinner } from '@/components/ui/spinner'
import { store } from '@/routes/login'
import { request } from '@/routes/password'

type Props = {
    status?: string
    canResetPassword: boolean
}

export default function Login({ status, canResetPassword }: Props) {
    return (
        <>
            <Head title="Iniciar sesión" />

            <main className="grid min-h-screen bg-white lg:grid-cols-[58%_42%]">
                <section
                    className="relative hidden min-h-screen overflow-hidden bg-[#004f7d] lg:block"
                    aria-label="Identidad visual de LAFARYAT"
                >
                    <div
                        className="absolute inset-0 bg-cover bg-center"
                        style={{ backgroundImage: "url('/assets/lafaryat-pattern.webp')" }}
                    />
                    <div className="absolute inset-0 bg-gradient-to-br from-[#004f7d]/8 via-transparent to-[#003b5d]/28" />
                    <div className="absolute bottom-10 left-12 rounded-lg border border-white/20 bg-[#003f64]/70 px-5 py-4 text-white shadow-xl backdrop-blur-sm">
                        <p className="text-xs font-bold uppercase tracking-[0.22em] text-lime-300">Sistema de almacen</p>
                        <p className="mt-1 max-w-sm text-sm text-white/85">
                            Control de productos, lotes, movimientos y vencimientos para la gestión farmacéutica.
                        </p>
                    </div>
                </section>

                <section className="flex min-h-screen items-center justify-center px-6 py-10 sm:px-12">
                    <div className="w-full max-w-sm">
                        <div className="mb-9 text-center">
                            <img
                                src="/assets/lafaryat-logo.webp"
                                alt="LAFARYAT"
                                className="mx-auto size-24 rounded-full object-cover"
                            />
                            <h1 className="mt-5 text-2xl font-bold text-[#004f7d]">¡Bienvenido!</h1>
                            <p className="mt-2 text-xs text-slate-500">
                                Ingresa tus credenciales autorizadas para iniciar sesión.
                            </p>
                        </div>

                        {status && (
                            <div className="mb-5 rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-center text-xs font-semibold text-emerald-700">
                                {status}
                            </div>
                        )}

                        <Form {...store.form()} resetOnSuccess={['password']} className="space-y-5">
                            {({ processing, errors }) => (
                                <>
                                    <div className="space-y-2">
                                        <Label htmlFor="username" className="text-xs font-semibold text-slate-700">Usuario</Label>
                                        <div className="relative">
                                            <UserRound className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
                                            <Input
                                                id="username"
                                                type="text"
                                                name="username"
                                                required
                                                autoFocus
                                                tabIndex={1}
                                                autoComplete="username"
                                                autoCapitalize="none"
                                                spellCheck={false}
                                                placeholder="Tu usuario"
                                                className="lafaryat-login-input h-11 rounded-lg border-slate-200 bg-white pl-10 text-sm text-slate-900 placeholder:text-slate-400 focus-visible:border-[#004f7d] focus-visible:ring-[#004f7d]/20"
                                            />
                                        </div>
                                        <InputError message={errors.username} />
                                    </div>

                                    <div className="space-y-2">
                                        <div className="flex items-center justify-between">
                                            <Label htmlFor="password" className="text-xs font-semibold text-slate-700">Contraseña</Label>
                                            {canResetPassword && (
                                                <TextLink href={request()} className="text-xs font-medium text-[#004f7d] hover:underline" tabIndex={5}>
                                                    ¿Olvidaste tu contraseña?
                                                </TextLink>
                                            )}
                                        </div>
                                        <div className="relative">
                                            <LockKeyhole className="pointer-events-none absolute left-3 top-1/2 z-10 size-4 -translate-y-1/2 text-slate-400" />
                                            <PasswordInput
                                                id="password"
                                                name="password"
                                                required
                                                tabIndex={2}
                                                autoComplete="current-password"
                                                placeholder="••••••••"
                                                className="lafaryat-login-input h-11 rounded-lg border-slate-200 bg-white pl-10 text-sm text-slate-900 placeholder:text-slate-400 focus-visible:border-[#004f7d] focus-visible:ring-[#004f7d]/20"
                                            />
                                        </div>
                                        <InputError message={errors.password} />
                                    </div>

                                    <div className="flex items-center gap-2">
                                        <Checkbox
                                            id="remember"
                                            name="remember"
                                            tabIndex={3}
                                            className="border-slate-300 data-[state=checked]:border-[#004f7d] data-[state=checked]:bg-[#004f7d]"
                                        />
                                        <Label htmlFor="remember" className="cursor-pointer text-xs text-slate-500">Recordarme</Label>
                                    </div>

                                    <Button
                                        type="submit"
                                        className="h-11 w-full bg-[#004f7d] text-sm font-semibold text-white shadow-sm hover:bg-[#003f64]"
                                        tabIndex={4}
                                        disabled={processing}
                                        data-test="login-button"
                                    >
                                        {processing ? <Spinner className="size-4" /> : null}
                                        {processing ? 'Ingresando...' : 'Ingresar'}
                                    </Button>
                                </>
                            )}
                        </Form>

                        <p className="mt-8 text-center text-[11px] text-slate-400">
                            LAFARYAT · Sistema de gestión de almacen, un Producto creado por Jfelixh.
                        </p>
                    </div>
                </section>
            </main>
        </>
    )
}
