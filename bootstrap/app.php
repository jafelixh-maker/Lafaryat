<?php

use App\Http\Middleware\HandleAppearance;
use App\Http\Middleware\HandleInertiaRequests;
use Illuminate\Foundation\Application;
use Illuminate\Foundation\Configuration\Exceptions;
use Illuminate\Foundation\Configuration\Middleware;
use Illuminate\Http\Middleware\AddLinkHeadersForPreloadedAssets;
use Symfony\Component\HttpFoundation\Response;
use Illuminate\Http\Request;
use Inertia\Inertia;

return Application::configure(basePath: dirname(__DIR__))
    ->withRouting(
        web: __DIR__ . '/../routes/web.php',
        commands: __DIR__ . '/../routes/console.php',
        health: '/up',
    )
    ->withMiddleware(function (Middleware $middleware): void {
        // Detrás del balanceador de Laravel Cloud: respeta X-Forwarded-* (HTTPS, IP real)
        $middleware->trustProxies(at: '*');

        $middleware->encryptCookies(except: ['appearance', 'sidebar_state']);

        $middleware->web(append: [
            HandleAppearance::class,
            \App\Http\Middleware\EnforceAccountPolicy::class,
            HandleInertiaRequests::class,
            AddLinkHeadersForPreloadedAssets::class,
        ]);
        $middleware->alias([
            'permission' => \Spatie\Permission\Middleware\PermissionMiddleware::class,
            'role'       => \Spatie\Permission\Middleware\RoleMiddleware::class,
            'role_or_permission' => \Spatie\Permission\Middleware\RoleOrPermissionMiddleware::class,
        ]);
    })
    ->withExceptions(function (Exceptions $exceptions) {

        // Reglas de negocio: volver a la pantalla con un aviso claro
        $exceptions->render(function (\App\Exceptions\BusinessRuleException $e, Request $request) {
            if ($request->expectsJson()) {
                return response()->json(['message' => $e->getMessage()], 422);
            }

            return back()->with('error', $e->getMessage());
        });

        // Renderiza errores HTTP como páginas Inertia
        $exceptions->respond(function (Response $response, \Throwable $exception, Request $request) {

            $status = $response->getStatusCode();

            // Solo intercepta errores HTTP conocidos en requests web (no API)
            if (! in_array($status, [403, 404, 419, 429, 500, 503])) {
                return $response;
            }

            // Solo para requests que esperan HTML (no JSON/API)
            if ($request->expectsJson()) {
                return $response;
            }

            return Inertia::render('Error/index', ['status' => $status])
                ->toResponse($request)
                ->setStatusCode($status);
        });
    })->create();
