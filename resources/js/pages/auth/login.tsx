"use client"

import { Form } from '@inertiajs/react'
import { Activity, ShieldCheck, Database, Layers } from 'lucide-react'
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
            <div className="min-h-screen w-full grid grid-cols-1 lg:grid-cols-12 bg-white font-sans">

                <div className="hidden lg:flex lg:col-span-7 xl:col-span-8 bg-slate-950 relative flex-col justify-between p-12 overflow-hidden select-none">
                    <div className="absolute inset-0 bg-[radial-gradient(circle_at_30%_30%,#215de5_0%,transparent_45%)] opacity-20 z-0" />
                    <div className="absolute inset-0 bg-[linear-gradient(to_right,#1e293b_1px,transparent_1px),linear-gradient(to_bottom,#1e293b_1px,transparent_1px)] bg-[size:4rem_4rem] [mask-image:radial-gradient(ellipse_60%_50%_at_50%_0%,#000_70%,transparent_100%)] opacity-15 z-0" />

                    {/* Header Izquierdo: Identidad de Marca */}
                    <div className="flex items-center gap-3 z-10">
                        <div className="h-9 w-9 rounded-xl bg-[#215de5] flex items-center justify-center shadow-lg shadow-[#215de5]/30">
                            <Layers className="h-5 w-5 text-white" />
                        </div>
                        <div>
                            <span className="text-sm font-black tracking-wider uppercase text-white font-mono">Core <span className="text-[#215de5]">Kardex</span></span>
                            <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest leading-none mt-0.5">SaaS Platform</p>
                        </div>
                    </div>

                    {/* Centro: Mensaje de Impacto sobre el Control del Sistema */}
                    <div className="max-w-2xl space-y-6 z-10 my-auto">
                        <div className="inline-flex items-center gap-2 px-3 py-1 bg-white/5 border border-white/10 rounded-full backdrop-blur-sm">
                            <Activity className="h-3.5 w-3.5 text-[#215de5] animate-pulse" />
                            <span className="text-[10px] font-bold text-slate-300 uppercase tracking-wider font-mono">Infraestructura Centralizada Activa</span>
                        </div>
                        <h2 className="text-4xl xl:text-5xl font-black tracking-tight text-white leading-[1.1]">
                            Control absoluto de trazabilidad, stock y vencimientos.
                        </h2>
                        <p className="text-sm font-medium text-slate-400 leading-relaxed max-w-lg">
                            Diseñado bajo estrictos estándares de ingeniería para optimizar flujos logísticos, mitigar mermas y consolidar inventarios masivos en tiempo real.
                        </p>
                    </div>

                    {/* Footer Izquierdo: Métricas del Ecosistema */}
                    <div className="grid grid-cols-3 gap-6 pt-6 border-t border-white/10 z-10 max-w-xl">
                        <div className="space-y-1">
                            <div className="flex items-center gap-1.5 text-slate-400 text-[10px] font-bold uppercase tracking-wider">
                                <ShieldCheck className="h-3.5 w-3.5 text-[#215de5]" /> Seguridad
                            </div>
                            <p className="text-xs font-bold text-slate-200">Passkey & SSL End-to-End</p>
                        </div>
                        <div className="space-y-1">
                            <div className="flex items-center gap-1.5 text-slate-400 text-[10px] font-bold uppercase tracking-wider">
                                <Database className="h-3.5 w-3.5 text-[#215de5]" /> Base de datos
                            </div>
                            <p className="text-xs font-bold text-slate-200">Kardex Centralizado</p>
                        </div>
                    </div>
                </div>

                <div className="flex flex-col justify-center items-center p-6 sm:p-12 lg:col-span-5 xl:col-span-4 bg-white min-h-screen relative">

                    <div className="w-full max-w-sm space-y-6">
                        <div className="space-y-2 text-center lg:text-left">
                            <h1 className="text-2xl font-black tracking-tight text-slate-950">
                                Iniciar Sesión
                            </h1>
                            <p className="text-xs font-semibold text-slate-400">
                                Introduce tus credenciales autorizadas para ingresar.
                            </p>
                        </div>

                        {status && (
                            <div className="p-3 bg-emerald-50 border border-emerald-100 rounded-xl text-center text-xs font-bold text-emerald-700 animate-scaleUp">
                                {status}
                            </div>
                        )}

                        <Form
                            {...store.form()}
                            resetOnSuccess={['password']}
                            className="space-y-4"
                        >
                            {({ processing, errors }) => {
                                return (
                                    <>
                                        <div className="space-y-4">
                                            {/* Input: Email */}
                                            <div className="grid gap-1.5">
                                                <Label htmlFor="email" className="text-[11px] font-bold text-slate-700 uppercase tracking-wide">
                                                    Correo Electrónico
                                                </Label>
                                                <Input
                                                    id="email"
                                                    type="email"
                                                    name="email"
                                                    required
                                                    autoFocus
                                                    tabIndex={1}
                                                    autoComplete="email"
                                                    placeholder="ejemplo@correo.com"
                                                    className="h-10 text-xs font-medium border-slate-200 focus-visible:ring-offset-0 focus-visible:ring-1 focus-visible:ring-[#215de5] focus-visible:border-[#215de5] rounded-xl bg-slate-50/50"
                                                />
                                                <InputError message={errors.email} />
                                            </div>

                                            {/* Input: Password */}
                                            <div className="grid gap-1.5">
                                                <div className="flex items-center justify-between">
                                                    <Label htmlFor="password" className="text-[11px] font-bold text-slate-700 uppercase tracking-wide">
                                                        Contraseña
                                                    </Label>
                                                    {canResetPassword && (
                                                        <TextLink
                                                            href={request()}
                                                            className="text-xs font-bold text-[#215de5] hover:text-[#215de5]/80 transition-colors"
                                                            tabIndex={5}
                                                        >
                                                            ¿La olvidaste?
                                                        </TextLink>
                                                    )}
                                                </div>
                                                <PasswordInput
                                                    id="password"
                                                    name="password"
                                                    required
                                                    tabIndex={2}
                                                    autoComplete="current-password"
                                                    placeholder="••••••••"
                                                    className="h-10 text-xs font-medium border-slate-200 focus-visible:ring-offset-0 focus-visible:ring-1 focus-visible:ring-[#215de5] focus-visible:border-[#215de5] rounded-xl bg-slate-50/50"
                                                />
                                                <InputError message={errors.password} />
                                            </div>

                                            {/* Checkbox: Recordar */}
                                            <div className="flex items-center space-x-2.5 pt-1">
                                                <Checkbox
                                                    id="remember"
                                                    name="remember"
                                                    tabIndex={3}
                                                    className="border-slate-300 rounded focus:ring-[#215de5] data-[state=checked]:bg-[#215de5] data-[state=checked]:border-[#215de5]"
                                                />
                                                <Label htmlFor="remember" className="text-xs font-bold text-slate-500 cursor-pointer select-none">
                                                    Mantener sesión activa
                                                </Label>
                                            </div>

                                            {/* Botón Submit */}
                                            <Button
                                                type="submit"
                                                className="w-full h-10 mt-2 bg-[#215de5] hover:bg-[#215de5]/90 text-white text-xs font-bold tracking-wide rounded-xl shadow-md shadow-[#215de5]/10 transition-all active:scale-[0.98]"
                                                tabIndex={4}
                                                disabled={processing}
                                                data-test="login-button"
                                            >
                                                {processing ? (
                                                    <div className="flex items-center gap-2 justify-center">
                                                        <Spinner className="h-4 w-4 text-white" />
                                                        <span>Autenticando...</span>
                                                    </div>
                                                ) : (
                                                    <span>Ingresar al Sistema</span>
                                                )}
                                            </Button>
                                        </div>
                                    </>
                                )
                            }}
                        </Form>
                    </div>

                </div>

            </div>
        </>
    )
}

