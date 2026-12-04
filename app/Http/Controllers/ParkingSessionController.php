<?php

namespace App\Http\Controllers;

use App\Models\ParkingSession;
use App\Models\ParkingSlot;
use App\Models\Vehicle;
use App\Support\Frontend;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Symfony\Component\HttpFoundation\Response;

class ParkingSessionController extends Controller
{
    private const LOST_TICKET_SURCHARGE = 50000;

    public function index(Request $request): Response
    {
        $query = ParkingSession::with(['vehicle', 'slot', 'payment'])->latest('entry_at');

        if ($request->filled('status') && $request->string('status')->toString() !== 'ALL') {
            $query->where('status', $request->string('status')->toString());
        }

        if ($request->filled('search')) {
            $search = trim($request->string('search')->toString());
            $query->whereHas('vehicle', fn ($q) => $q->where('plate_number', 'like', "%{$search}%"));
        }

        $sessions = $query->paginate(15)->withQueryString();
        $sessions->getCollection()->transform(function (ParkingSession $session) {
            return [
                'id' => $session->id,
                'entry_at' => $session->entry_at?->toIso8601String(),
                'exit_at' => $session->exit_at?->toIso8601String(),
                'fee' => $session->status === 'ACTIVE' ? $this->calculateFee($session) : (int) $session->fee,
                'status' => $session->status,
                'is_paid' => (bool) $session->payment,
                'vehicle' => $session->vehicle ? [
                    'plate_number' => $session->vehicle->plate_number,
                    'vehicle_type' => $session->vehicle->vehicle_type,
                    'owner_name' => $session->vehicle->owner_name,
                    'phone' => $session->vehicle->phone,
                ] : null,
                'slot' => $session->slot ? [
                    'id' => $session->slot->id,
                    'code' => $session->slot->code,
                    'floor' => $session->slot->floor,
                    'zone' => $session->slot->zone,
                ] : null,
            ];
        });

        return Frontend::render('Sessions/Index', [
            'sessions' => $sessions,
            'availableSlots' => ParkingSlot::where('status', 'AVAILABLE')
                ->orderBy('code')
                ->get(['id', 'code', 'floor', 'zone', 'vehicle_type']),
            'filters' => $request->only(['status', 'search']),
            'lostTicketSurcharge' => self::LOST_TICKET_SURCHARGE,
        ]);
    }

    public function entry(Request $request)
    {
        $data = $request->validate([
            'plate_number' => 'required|string|max:30',
            'vehicle_type' => 'required|in:CAR,MOTORBIKE,ELECTRIC,BICYCLE,OTHER',
            'slot_id' => 'required|exists:parking_slots,id',
            'owner_name' => 'nullable|string|max:120',
            'phone' => 'nullable|string|max:30',
        ]);

        return DB::transaction(function () use ($data) {
            $slot = ParkingSlot::whereKey($data['slot_id'])->lockForUpdate()->firstOrFail();

            if ($slot->status !== 'AVAILABLE') {
                return back()->with('error', 'Vị trí này không còn trống.');
            }

            if ($slot->vehicle_type !== $data['vehicle_type']) {
                return back()->with('error', "Vị trí {$slot->code} chỉ dành cho loại xe {$slot->vehicle_type}.");
            }

            $plate = strtoupper(trim($data['plate_number']));

            $vehicle = Vehicle::firstOrCreate(
                ['plate_number' => $plate],
                [
                    'vehicle_type' => $data['vehicle_type'],
                    'owner_name' => $data['owner_name'] ?? null,
                    'phone' => $data['phone'] ?? null,
                ]
            );

            if (ParkingSession::where('vehicle_id', $vehicle->id)->where('status', 'ACTIVE')->exists()) {
                return back()->with('error', 'Xe này đang có phiên gửi chưa kết thúc.');
            }

            $slot->update(['status' => 'OCCUPIED']);

            ParkingSession::create([
                'vehicle_id' => $vehicle->id,
                'parking_slot_id' => $slot->id,
                'entry_at' => now(),
                'status' => 'ACTIVE',
            ]);

            return back()->with('success', "Đã ghi nhận xe {$plate} vào vị trí {$slot->code}.");
        });
    }

    public function exitPreview(ParkingSession $session): Response
    {
        abort_unless($session->status === 'ACTIVE', 404);
        $session->load(['vehicle', 'slot']);
        $fee = $this->calculateFee($session);

        return Frontend::render('Sessions/Exit', [
            'session' => [
                'id' => $session->id,
                'entry_at' => $session->entry_at->toIso8601String(),
                'duration_hours' => max(1, (int) ceil($session->entry_at->diffInMinutes(now()) / 60)),
                'vehicle' => $session->vehicle,
                'slot' => $session->slot,
            ],
            'fee' => $fee,
            'lostTicketSurcharge' => self::LOST_TICKET_SURCHARGE,
        ]);
    }

    public function exitProcess(Request $request, ParkingSession $session)
    {
        return DB::transaction(function () use ($session) {
            $lockedSession = ParkingSession::whereKey($session->id)
                ->lockForUpdate()
                ->with(['slot', 'vehicle'])
                ->firstOrFail();

            if ($lockedSession->status !== 'ACTIVE') {
                return back()->with('error', 'Phiên gửi xe đã kết thúc.');
            }

            $fee = $this->calculateFee($lockedSession);

            $lockedSession->update([
                'exit_at' => now(),
                'fee' => $fee,
                'status' => 'COMPLETED',
            ]);

            $lockedSession->slot->update(['status' => 'AVAILABLE']);

            return redirect()
                ->route('payments.index')
                ->with('success', 'Đã cho xe '.($lockedSession->vehicle->plate_number ?? '').' ra bãi. Phí cần thu: '.number_format($fee).' VNĐ.');
        });
    }

    public function cancel(ParkingSession $session)
    {
        return DB::transaction(function () use ($session) {
            $lockedSession = ParkingSession::whereKey($session->id)
                ->lockForUpdate()
                ->with(['slot', 'vehicle'])
                ->firstOrFail();

            if ($lockedSession->status !== 'ACTIVE') {
                return back()->with('error', 'Chỉ có thể hủy phiên đang hoạt động.');
            }

            $lockedSession->update([
                'exit_at' => now(),
                'fee' => 0,
                'status' => 'CANCELLED',
            ]);

            $lockedSession->slot->update(['status' => 'AVAILABLE']);

            return back()->with('success', 'Đã hủy phiên xe '.($lockedSession->vehicle->plate_number ?? '').' và giải phóng vị trí '.$lockedSession->slot->code.'.');
        });
    }

    public function lostTicket(ParkingSession $session)
    {
        return DB::transaction(function () use ($session) {
            $lockedSession = ParkingSession::whereKey($session->id)
                ->lockForUpdate()
                ->with(['slot', 'vehicle'])
                ->firstOrFail();

            if ($lockedSession->status !== 'ACTIVE') {
                return back()->with('error', 'Phiên gửi xe đã kết thúc.');
            }

            $totalFee = $this->calculateFee($lockedSession) + self::LOST_TICKET_SURCHARGE;

            $lockedSession->update([
                'exit_at' => now(),
                'fee' => $totalFee,
                'status' => 'LOST_TICKET',
            ]);

            $lockedSession->slot->update(['status' => 'AVAILABLE']);

            return redirect()
                ->route('payments.index')
                ->with('success', 'Đã lập biên bản mất vé cho xe '.($lockedSession->vehicle->plate_number ?? '').'. Tổng phí (gồm phụ thu mất vé): '.number_format($totalFee).' VNĐ.');
        });
    }

    private function calculateFee(ParkingSession $session): int
    {
        $hours = max(1, (int) ceil($session->entry_at->diffInMinutes(now()) / 60));

        return $hours * 10000;
    }
}
