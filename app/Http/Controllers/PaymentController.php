<?php

namespace App\Http\Controllers;

use App\Models\ParkingSession;
use App\Models\Payment;
use App\Support\Frontend;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Symfony\Component\HttpFoundation\Response;
use Symfony\Component\HttpFoundation\StreamedResponse;

class PaymentController extends Controller
{
    public function index(Request $request): Response
    {
        $pendingSessions = ParkingSession::with(['vehicle', 'slot'])
            ->whereIn('status', ['COMPLETED', 'LOST_TICKET'])
            ->whereDoesntHave('payment')
            ->latest('exit_at')
            ->paginate(15, ['*'], 'pending_page')
            ->withQueryString();

        $paymentsQuery = Payment::with(['session.vehicle', 'session.slot', 'user'])
            ->latest('paid_at');

        if ($request->filled('method') && $request->string('method')->toString() !== 'ALL') {
            $paymentsQuery->where('method', $request->string('method')->toString());
        }

        if ($request->filled('search')) {
            $search = trim($request->string('search')->toString());
            $paymentsQuery->whereHas('session.vehicle', fn ($q) => $q->where('plate_number', 'like', "%{$search}%"));
        }

        $payments = $paymentsQuery->paginate(12, ['*'], 'history_page')->withQueryString();

        $todayCash = (int) Payment::whereDate('paid_at', today())->where('method', 'CASH')->sum('amount');
        $todayTransfer = (int) Payment::whereDate('paid_at', today())->where('method', 'BANK_TRANSFER')->sum('amount');
        $pendingAmount = (int) ParkingSession::whereIn('status', ['COMPLETED', 'LOST_TICKET'])
            ->whereDoesntHave('payment')
            ->sum('fee');

        return Frontend::render('Payments/Index', [
            'sessions' => $pendingSessions,
            'payments' => $payments,
            'summary' => [
                'pendingCount' => $pendingSessions->total(),
                'pendingAmount' => $pendingAmount,
                'todayCash' => $todayCash,
                'todayTransfer' => $todayTransfer,
                'todayTotal' => $todayCash + $todayTransfer,
            ],
            'filters' => $request->only(['method', 'search']),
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

            if (! in_array($lockedSession->status, ['COMPLETED', 'LOST_TICKET'], true) || $lockedSession->payment) {
                return back()->with('error', 'Phiên không hợp lệ hoặc đã thanh toán.');
            }

            Payment::create([
                'parking_session_id' => $lockedSession->id,
                'amount' => $lockedSession->fee,
                'method' => $data['method'],
                'paid_at' => now(),
                'user_id' => $request->user()->id,
            ]);

            return back()->with('success', 'Đã thu '.number_format($lockedSession->fee).' VNĐ cho xe '.($lockedSession->vehicle->plate_number ?? '').'.');
        });
    }

    public function export(Request $request): StreamedResponse
    {
        $payments = Payment::with(['session.vehicle', 'session.slot', 'user'])
            ->latest('paid_at')
            ->when(
                $request->filled('method') && $request->string('method')->toString() !== 'ALL',
                fn ($q) => $q->where('method', $request->string('method')->toString())
            )
            ->get();

        $filename = 'bao-cao-thanh-toan-'.now()->format('Ymd-His').'.csv';

        return response()->streamDownload(function () use ($payments) {
            $handle = fopen('php://output', 'w');
            // UTF-8 BOM for proper Vietnamese rendering in Excel
            fwrite($handle, "\xEF\xBB\xBF");
            fputcsv($handle, ['Mã GD', 'Biển số', 'Vị trí', 'Giờ vào', 'Giờ ra', 'Số tiền (VNĐ)', 'Phương thức', 'Thời gian thu', 'Thu ngân']);

            foreach ($payments as $p) {
                fputcsv($handle, [
                    $p->id,
                    $p->session?->vehicle?->plate_number ?? 'N/A',
                    $p->session?->slot?->code ?? '—',
                    $p->session?->entry_at?->format('d/m/Y H:i') ?? '—',
                    $p->session?->exit_at?->format('d/m/Y H:i') ?? '—',
                    $p->amount,
                    $p->method === 'CASH' ? 'Tiền mặt' : 'Chuyển khoản',
                    $p->paid_at?->format('d/m/Y H:i') ?? '—',
                    $p->user?->name ?? 'N/A',
                ]);
            }

            fclose($handle);
        }, $filename, [
            'Content-Type' => 'text/csv; charset=UTF-8',
        ]);
    }
}
