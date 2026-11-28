<?php

namespace App\Http\Controllers;

use App\Models\ParkingSession;
use App\Models\ParkingSlot;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class ParkingSlotController extends Controller
{
    public function index(Request $request): Response
    {
        $query = ParkingSlot::with(['lot', 'sessions' => function ($q) {
            $q->where('status', 'ACTIVE')->with('vehicle');
        }])->orderBy('code');

        if ($request->filled('floor') && $request->string('floor')->toString() !== 'ALL') {
            $query->where('floor', $request->string('floor')->toString());
        }

        if ($request->filled('status') && $request->string('status')->toString() !== 'ALL') {
            $query->where('status', $request->string('status')->toString());
        }

        if ($request->filled('vehicle_type') && $request->string('vehicle_type')->toString() !== 'ALL') {
            $query->where('vehicle_type', $request->string('vehicle_type')->toString());
        }

        if ($request->filled('search')) {
            $search = trim($request->string('search')->toString());
            $query->where(function ($q) use ($search) {
                $q->where('code', 'like', "%{$search}%")
                    ->orWhereHas('sessions', function ($sq) use ($search) {
                        $sq->where('status', 'ACTIVE')
                            ->whereHas('vehicle', fn ($vq) => $vq->where('plate_number', 'like', "%{$search}%"));
                    });
            });
        }

        $slots = $query->get()->map(function (ParkingSlot $slot) {
            $activeSession = $slot->sessions->first();
            $estimatedFee = null;

            if ($activeSession) {
                $hours = max(1, (int) ceil($activeSession->entry_at->diffInMinutes(now()) / 60));
                $estimatedFee = $hours * 10000;
            }

            return [
                'id' => $slot->id,
                'code' => $slot->code,
                'floor' => $slot->floor,
                'zone' => $slot->zone,
                'vehicle_type' => $slot->vehicle_type,
                'status' => $slot->status,
                'lot_name' => $slot->lot?->name,
                'active_session' => $activeSession ? [
                    'id' => $activeSession->id,
                    'entry_at' => $activeSession->entry_at->toIso8601String(),
                    'estimated_fee' => $estimatedFee,
                    'vehicle' => [
                        'plate_number' => $activeSession->vehicle->plate_number,
                        'vehicle_type' => $activeSession->vehicle->vehicle_type,
                        'owner_name' => $activeSession->vehicle->owner_name,
                        'phone' => $activeSession->vehicle->phone,
                    ],
                ] : null,
            ];
        });

        $summary = ParkingSlot::query()
            ->selectRaw('status, count(*) as total')
            ->groupBy('status')
            ->pluck('total', 'status');

        $floors = ParkingSlot::query()->distinct()->orderBy('floor')->pluck('floor');

        return Inertia::render('ParkingSlots/Index', [
            'slots' => $slots,
            'floors' => $floors,
            'summary' => [
                'total' => (int) $summary->sum(),
                'available' => (int) ($summary['AVAILABLE'] ?? 0),
                'occupied' => (int) ($summary['OCCUPIED'] ?? 0),
                'reserved' => (int) ($summary['RESERVED'] ?? 0),
                'maintenance' => (int) (($summary['MAINTENANCE'] ?? 0) + ($summary['BLOCKED'] ?? 0)),
            ],
            'filters' => $request->only(['floor', 'status', 'vehicle_type', 'search']),
        ]);
    }

    public function updateStatus(Request $request, ParkingSlot $parkingSlot): RedirectResponse
    {
        $data = $request->validate([
            'status' => 'required|in:AVAILABLE,OCCUPIED,RESERVED,MAINTENANCE,BLOCKED',
        ]);

        if ($parkingSlot->status === 'OCCUPIED' && $data['status'] !== 'OCCUPIED') {
            return back()->with('error', 'Không đổi trạng thái ô đang có xe qua thao tác này.');
        }

        if ($data['status'] === 'OCCUPIED' && $parkingSlot->status !== 'OCCUPIED') {
            return back()->with('error', 'Không thể đặt thủ công sang OCCUPIED. Vui lòng dùng chức năng Xe vào.');
        }

        $parkingSlot->update($data);

        return back()->with('success', 'Đã cập nhật trạng thái vị trí ' . $parkingSlot->code . '.');
    }
}
