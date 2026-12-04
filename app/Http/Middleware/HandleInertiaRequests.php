<?php

namespace App\Http\Middleware;

use App\Models\ParkingSession;
use App\Models\ParkingSlot;
use Illuminate\Http\Request;
use Inertia\Middleware;

class HandleInertiaRequests extends Middleware
{
    protected $rootView = 'app';

    public function version(Request $request): ?string
    {
        return parent::version($request);
    }

    public function share(Request $request): array
    {
        return [
            ...parent::share($request),
            'auth' => [
                'user' => $request->user() ? [
                    'id' => $request->user()->id,
                    'name' => $request->user()->name,
                    'email' => $request->user()->email,
                    'role' => $request->user()->role,
                ] : null,
            ],
            'navBadges' => fn () => $request->user() ? [
                'availableSlots' => ParkingSlot::where('status', 'AVAILABLE')->count(),
                'activeSessions' => ParkingSession::where('status', 'ACTIVE')->count(),
                'pendingPayments' => ParkingSession::whereIn('status', ['COMPLETED', 'LOST_TICKET'])
                    ->whereDoesntHave('payment')
                    ->count(),
            ] : null,
            'flash' => [
                'success' => fn () => $request->session()->get('success'),
                'error' => fn () => $request->session()->get('error'),
            ],
        ];
    }
}
