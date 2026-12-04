<?php

use App\Http\Controllers\AuthController;
use App\Http\Controllers\DashboardController;
use App\Http\Controllers\ParkingSessionController;
use App\Http\Controllers\ParkingSlotController;
use App\Http\Controllers\PaymentController;
use App\Http\Controllers\VehicleController;
use App\Http\Middleware\RoleMiddleware;
use Illuminate\Support\Facades\Route;

Route::get('/login', [AuthController::class, 'show'])->name('login');
Route::post('/login', [AuthController::class, 'login'])->name('login.post');

Route::middleware('auth')->group(function () {
    Route::post('/logout', [AuthController::class, 'logout'])->name('logout');

    Route::get('/', [DashboardController::class, 'index'])->name('dashboard');
    Route::get('/parking-slots', [ParkingSlotController::class, 'index'])->name('parking-slots.index');
    Route::get('/vehicles', [VehicleController::class, 'index'])->name('vehicles.index');

    Route::middleware(RoleMiddleware::class . ':admin,operator')->group(function () {
        Route::patch('/parking-slots/{parkingSlot}/status', [ParkingSlotController::class, 'updateStatus'])
            ->name('parking-slots.status');

        Route::get('/sessions', [ParkingSessionController::class, 'index'])->name('sessions.index');
        Route::post('/sessions/entry', [ParkingSessionController::class, 'entry'])->name('sessions.entry');
        Route::get('/sessions/{session}/exit', [ParkingSessionController::class, 'exitPreview'])->name('sessions.exit-preview');
        Route::post('/sessions/{session}/exit', [ParkingSessionController::class, 'exitProcess'])->name('sessions.exit');
        Route::post('/sessions/{session}/cancel', [ParkingSessionController::class, 'cancel'])->name('sessions.cancel');
        Route::post('/sessions/{session}/lost-ticket', [ParkingSessionController::class, 'lostTicket'])->name('sessions.lost-ticket');
    });

    Route::middleware(RoleMiddleware::class . ':admin,cashier,operator')->group(function () {
        Route::get('/payments', [PaymentController::class, 'index'])->name('payments.index');
        Route::get('/payments/export', [PaymentController::class, 'export'])->name('payments.export');
        Route::post('/payments/{session}', [PaymentController::class, 'store'])->name('payments.store');
    });
});
