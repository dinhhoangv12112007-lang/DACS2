<?php

namespace App\Http\Controllers;

use App\Models\Vehicle;
use App\Support\Frontend;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class VehicleController extends Controller
{
    public function index(Request $request): Response
    {
        $query = Vehicle::query()
            ->withCount('sessions')
            ->with(['sessions' => fn ($q) => $q->where('status', 'ACTIVE')->with('slot')])
            ->orderByDesc('id');

        if ($request->filled('vehicle_type') && $request->string('vehicle_type')->toString() !== 'ALL') {
            $query->where('vehicle_type', $request->string('vehicle_type')->toString());
        }

        if ($request->filled('search')) {
            $search = trim($request->string('search')->toString());
            $query->where(function ($q) use ($search) {
                $q->where('plate_number', 'like', "%{$search}%")
                    ->orWhere('owner_name', 'like', "%{$search}%")
                    ->orWhere('phone', 'like', "%{$search}%");
            });
        }

        return Frontend::render('Vehicles/Index', [
            'vehicles' => $query->paginate(20)->withQueryString(),
            'filters' => $request->only(['vehicle_type', 'search']),
        ]);
    }
}
