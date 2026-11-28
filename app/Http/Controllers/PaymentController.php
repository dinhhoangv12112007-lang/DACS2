<?php

namespace App\Http\Controllers;

use App\Models\ParkingSession;
use App\Models\Payment;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;
use Inertia\Response;

class PaymentController extends Controller
{
    public function index(): Response
    {
        $pendingSessions = ParkingSession::with(['vehicle', 'slot'])
            ->where('status', 'COMPLETED')
            ->whereDoesntHave('payment')
            ->latest('exit_at')
            ->paginate(15, ['*'], 'pending_page');

        $payments = Payment::with(['session.vehicle', 'session.slot', 'user'])
            ->latest('paid_at')
            ->paginate(12, ['*'], 'history_page');

        $todayCash = (int) Payment::whereDate('paid_at', today())->where('method', 'CASH')->sum('amount');
        $todayTransfer = (int) Payment::whereDate('paid_at', today())->where('method', 'BANK_TRANSFER')->sum('amount');
        $pendingAmount = (int) ParkingSession::where('status', 'COMPLETED')->whereDoesntHave('payment')->sum('fee');

        return Inertia::render('Payments/Index', [
            'sessions' => $pendingSessions,
            'payments' => $payments,
            'summary' => [
                'pendingCount' => $pendingSessions->total(),
                'pendingAmount' => $pendingAmount,
                'todayCash' => $todayCash,
                'todayTransfer' => $todayTransfer,
                'todayTotal' => $todayCash + $todayTransfer,
            ],
        ]);
    }

    public function store(Request $request, ParkingSession $session)
    {
        $data = $request->validate([
            'method' => 'required|in:CASH,BANK_TRANSFER',
        ]);

        return DB::transaction(function () use ($request, $session, $data) {
            $lockedSession = ParkingSession::whereKey($session->id)
                ->lockForUpdate()
                ->with(['payment', 'vehicle'])
                ->firstOrFail();

            if ($lockedSession->status !== 'COMPLETED' || $lockedSession->payment) {
                return back()->with('error', 'Phiên không hợp lệ hoặc đã thanh toán.');
            }

            Payment::create([
                'parking_session_id' => $lockedSession->id,
                'amount' => $lockedSession->fee,
                'method' => $data['method'],
                'paid_at' => now(),
                'user_id' => $request->user()->id,
            ]);

            return back()->with('success', 'Đã thu ' . number_format($lockedSession->fee) . ' VNĐ cho xe ' . ($lockedSession->vehicle->plate_number ?? '') . '.');
        });
    }
}
