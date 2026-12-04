<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class FrontendRedirects
{
    public function handle(Request $request, Closure $next): Response
    {
        $response = $next($request);

        // Fetch must follow write redirects with GET, including PATCH status updates.
        if ($request->expectsJson() && $response->getStatusCode() === 302
            && in_array($request->method(), ['PUT', 'PATCH', 'DELETE'], true)) {
            $response->setStatusCode(303);
        }

        return $response;
    }
}
