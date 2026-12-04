<?php

namespace App\Http\Controllers;

use App\Models\ParkingSession;
use App\Models\ParkingSlot;
use App\Models\Payment;
use App\Models\Vehicle;
use App\Support\Frontend;
use Illuminate\Support\Carbon;
use Symfony\Component\HttpFoundation\Response;

class DashboardController extends Controller
{
    public function index(): Response
    {
        $countsByStatus = ParkingSlot::query()
            ->selectRaw('status, count(*) as total')
            ->groupBy('status')
            ->pluck('total', 'status');

        $countsByType = ParkingSlot::query()
            ->selectRaw('vehicle_type, status, count(*) as total')
            ->groupBy('vehicle_type', 'status')
            ->get();

        $todayCash = (int) Payment::whereDate('paid_at', today())->where('method', 'CASH')->sum('amount');
        $todayTransfer = (int) Payment::whereDate('paid_at', today())->where('method', 'BANK_TRANSFER')->sum('amount');
        $todayRevenue = $todayCash + $todayTransfer;
        $todayPaymentsCount = Payment::whereDate('paid_at', today())->count();
        $pendingPaymentsCount = ParkingSession::whereIn('status', ['COMPLETED', 'LOST_TICKET'])
            ->whereDoesntHave('payment')
            ->count();

        $revenueByDayRaw = Payment::query()
            ->where('paid_at', '>=', now()->subDays(6)->startOfDay())
            ->selectRaw('DATE(paid_at) as day, SUM(amount) as total')
            ->groupBy('day')
            ->pluck('total', 'day');

        $revenueChart = collect(range(6, 0))->map(function (int $daysAgo) use ($revenueByDayRaw) {
            $date = Carbon::today()->subDays($daysAgo);
            $key = $date->toDateString();

            return [
                'label' => $date->format('d/m'),
                'amount' => (int) ($revenueByDayRaw[$key] ?? 0),
            ];
        })->values();

        return Frontend::render('Dashboard/Index', [
            'stats' => [
                'totalSlots' => (int) $countsByStatus->sum(),
                'available' => (int) ($countsByStatus['AVAILABLE'] ?? 0),
                'occupied' => (int) ($countsByStatus['OCCUPIED'] ?? 0),
                'reserved' => (int) ($countsByStatus['RESERVED'] ?? 0),
                'maintenance' => (int) (($countsByStatus['MAINTENANCE'] ?? 0) + ($countsByStatus['BLOCKED'] ?? 0)),
                'activeSessions' => ParkingSession::where('status', 'ACTIVE')->count(),
                'vehicleCount' => Vehicle::count(),
                'todayRevenue' => $todayRevenue,
                'todayCash' => $todayCash,
                'todayTransfer' => $todayTransfer,
                'todayPaymentsCount' => $todayPaymentsCount,
                'pendingPaymentsCount' => $pendingPaymentsCount,
            ],
            'typeBreakdown' => $countsByType,
            'revenueChart' => $revenueChart,
            'recentSessions' => ParkingSession::with(['vehicle', 'slot', 'payment'])
                ->latest()
                ->take(8)
                ->get(),
        ]);
    }
}
