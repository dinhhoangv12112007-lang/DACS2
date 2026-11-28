<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void {
        Schema::create('parking_sessions', function (Blueprint $table) {
            $table->id();
            $table->foreignId('vehicle_id')->constrained()->cascadeOnDelete();
            $table->foreignId('parking_slot_id')->constrained()->restrictOnDelete();
            $table->timestamp('entry_at');
            $table->timestamp('exit_at')->nullable();
            $table->unsignedBigInteger('fee')->default(0);
            $table->enum('status', ['ACTIVE','COMPLETED','LOST_TICKET','CANCELLED'])->default('ACTIVE');
            $table->timestamps();
        });
    }
    public function down(): void { Schema::dropIfExists('parking_sessions'); }
};
