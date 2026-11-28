<?php

namespace Database\Seeders;

use App\Models\ParkingLot;
use App\Models\ParkingSession;
use App\Models\ParkingSlot;
use App\Models\User;
use App\Models\Vehicle;
use Illuminate\Database\Seeder;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\Hash;

class DatabaseSeeder extends Seeder
{
    public function run(): void
    {
        $accounts = [
            ['Admin', 'admin@parking.local', 'admin'],
            ['Nhân viên vận hành', 'operator@parking.local', 'operator'],
            ['Thu ngân', 'cashier@parking.local', 'cashier'],
        ];

        foreach ($accounts as [$name, $email, $role]) {
            User::firstOrCreate(
                ['email' => $email],
                ['name' => $name, 'password' => Hash::make('Parking@123')]
            )->forceFill(['role' => $role])->save();
        }

        if (ParkingLot::exists()) {
            return;
        }

        $lot = ParkingLot::create([
            'code' => 'LOT-A',
            'name' => 'Bãi đỗ trung tâm',
            'address' => 'Khu trung tâm',
            'capacity' => 60,
            'status' => 'ACTIVE',
        ]);

        for ($i = 1; $i <= 60; $i++) {
            ParkingSlot::create([
                'parking_lot_id' => $lot->id,
                'code' => sprintf('A-%03d', $i),
                'floor' => $i <= 30 ? '1' : '2',
                'zone' => $i <= 30 ? 'A1' : 'A2',
                'vehicle_type' => $i % 3 === 0 ? 'MOTORBIKE' : 'CAR',
                'status' => ($i >= 13 && $i <= 15) ? 'RESERVED' : 'AVAILABLE',
            ]);
        }

        $plates = ['30A-12345', '51B-45678', '75C-98765', '29D-24680', '43E-13579', '88F-11111', '92G-22222', '14H-33333'];

        foreach ($plates as $idx => $plate) {
            $vehicleType = $idx % 2 ? 'MOTORBIKE' : 'CAR';

            $vehicle = Vehicle::create([
                'plate_number' => $plate,
                'vehicle_type' => $vehicleType,
                'brand' => ['Toyota', 'Honda', 'VinFast', 'Mazda'][$idx % 4],
                'color' => ['Trắng', 'Đen', 'Đỏ', 'Xám'][$idx % 4],
                'owner_name' => 'Khách ' . ($idx + 1),
                'phone' => '09' . str_pad((string) ($idx + 1), 8, '0', STR_PAD_LEFT),
            ]);

            if ($idx < 6) {
                $slot = ParkingSlot::where('parking_lot_id', $lot->id)
                    ->where('status', 'AVAILABLE')
                    ->where('vehicle_type', $vehicleType)
                    ->first();

                if ($slot) {
                    $slot->update(['status' => 'OCCUPIED']);
                    ParkingSession::create([
                        'vehicle_id' => $vehicle->id,
                        'parking_slot_id' => $slot->id,
                        'entry_at' => Carbon::now()->subHours($idx + 1),
                        'status' => 'ACTIVE',
                    ]);
                }
            }
        }
    }
}
