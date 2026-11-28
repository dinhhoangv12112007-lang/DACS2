<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void {
        Schema::create('parking_slots', function (Blueprint $table) {
            $table->id();
            $table->foreignId('parking_lot_id')->constrained()->cascadeOnDelete();
            $table->string('code');
            $table->string('floor')->default('1');
            $table->string('zone')->default('A');
            $table->enum('vehicle_type', ['CAR','MOTORBIKE','ELECTRIC','BICYCLE','OTHER'])->default('CAR');
            $table->enum('status', ['AVAILABLE','OCCUPIED','RESERVED','MAINTENANCE','BLOCKED'])->default('AVAILABLE');
            $table->timestamps();
            $table->unique(['parking_lot_id','code']);
        });
    }
    public function down(): void { Schema::dropIfExists('parking_slots'); }
};
