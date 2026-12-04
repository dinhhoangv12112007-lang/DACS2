<?php

namespace App\Support;

use App\Models\ParkingSession;
use App\Models\ParkingSlot;
use Symfony\Component\HttpFoundation\Response;

class Frontend
{
    public static function render(string $page, array $data = []): Response
    {
        $request = request();
        $user = $request->user();
        $payload = [
            'page' => $page,
            'data' => $data,
            'auth' => ['user' => $user ? $user->only(['id', 'name', 'email', 'role']) : null],
            'navBadges' => $user ? [
                'availableSlots' => ParkingSlot::where('status', 'AVAILABLE')->count(),
                'activeSessions' => ParkingSession::where('status', 'ACTIVE')->count(),
                'pendingPayments' => ParkingSession::whereIn('status', ['COMPLETED', 'LOST_TICKET'])
                    ->whereDoesntHave('payment')->count(),
            ] : null,
            'flash' => [
                'success' => $request->session()->get('success'),
                'error' => $request->session()->get('error'),
            ],
            'errors' => $request->session()->get('errors')?->getBag('default')->getMessages() ?? [],
            'csrfToken' => csrf_token(),
        ];
        $headers = ['Cache-Control' => 'no-store, private', 'Vary' => 'Accept', 'X-Content-Type-Options' => 'nosniff'];

        if ($request->expectsJson()) {
            return response()->json($payload, 200, $headers);
        }

        // JSON_HEX_TAG prevents a value containing </script> from escaping this data block.
        $json = json_encode($payload, JSON_HEX_TAG | JSON_HEX_AMP | JSON_HEX_APOS | JSON_HEX_QUOT | JSON_THROW_ON_ERROR);
        $html = str_replace('__PAGE_DATA__', $json, file_get_contents(resource_path('html/app.html')));

        return response($html, 200, $headers);
    }
}
