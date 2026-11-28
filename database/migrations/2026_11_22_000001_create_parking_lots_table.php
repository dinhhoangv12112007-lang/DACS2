<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void {
        Schema::create('parking_lots', function (Blueprint $table) {
            $table->id();
            $table->string('code')->unique();
            $table->string('name');
            $table->string('address')->nullable();
            $table->unsignedInteger('capacity')->default(0);
            $table->enum('status', ['ACTIVE','INACTIVE','MAINTENANCE'])->default('ACTIVE');
            $table->timestamps();
        });
    }
    public function down(): void { Schema::dropIfExists('parking_lots'); }
};
