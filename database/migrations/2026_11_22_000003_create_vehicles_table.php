<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void {
        Schema::create('vehicles', function (Blueprint $table) {
            $table->id();
            $table->string('plate_number')->unique();
            $table->enum('vehicle_type', ['CAR','MOTORBIKE','ELECTRIC','BICYCLE','OTHER'])->default('CAR');
            $table->string('brand')->nullable();
            $table->string('color')->nullable();
            $table->string('owner_name')->nullable();
            $table->string('phone')->nullable();
            $table->timestamps();
        });
    }
    public function down(): void { Schema::dropIfExists('vehicles'); }
};
