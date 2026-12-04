<?php

use App\Http\Middleware\RequireRole;
use App\Http\Middleware\ResolveBusiness;
use App\Support\CurrentBusiness;
use Illuminate\Auth\AuthenticationException;
use Illuminate\Foundation\Application;
use Illuminate\Foundation\Configuration\Exceptions;
use Illuminate\Foundation\Configuration\Middleware;
use Illuminate\Http\Request;
use Illuminate\Validation\ValidationException;
use Symfony\Component\HttpKernel\Exception\HttpExceptionInterface;
use Symfony\Component\HttpKernel\Exception\NotFoundHttpException;

return Application::configure(basePath: dirname(__DIR__))
    ->withRouting(
        web: __DIR__.'/../routes/web.php',
        api: __DIR__.'/../routes/api.php',
        commands: __DIR__.'/../routes/console.php',
        health: '/up',
    )
    ->withMiddleware(function (Middleware $middleware): void {
        $middleware->alias(['business' => ResolveBusiness::class, 'role' => RequireRole::class]);
        // The API has no login page to redirect to, whatever the Accept header says.
        $middleware->redirectGuestsTo(fn (Request $request) => $request->is('api/*') ? null : '/');
    })
    ->withSingletons([CurrentBusiness::class => CurrentBusiness::class])
    ->withExceptions(function (Exceptions $exceptions): void {
        // The web app reads errors as {"error": "..."}.
        $exceptions->render(function (Throwable $e, Request $request) {
            if (! $request->is('api/*')) {
                return null;
            }

            return match (true) {
                $e instanceof ValidationException => response()->json(['error' => $e->validator->errors()->first()], 422),
                $e instanceof AuthenticationException => response()->json(['error' => 'Invalid or expired token'], 401),
                $e instanceof NotFoundHttpException => response()->json(['error' => 'Not found'], 404),
                $e instanceof HttpExceptionInterface => response()->json(['error' => $e->getMessage() ?: 'Request failed'], $e->getStatusCode()),
                default => null,
            };
        });
    })->create();
