<?php
use Illuminate\Database\Migrations\Migration;use Illuminate\Database\Schema\Blueprint;use Illuminate\Support\Facades\Schema;
return new class extends Migration {public function up():void{Schema::create('payments',function(Blueprint $t){$t->id();$t->foreignId('parking_session_id')->unique()->constrained()->cascadeOnDelete();$t->unsignedBigInteger('amount');$t->enum('method',['CASH','BANK_TRANSFER']);$t->timestamp('paid_at');$t->foreignId('user_id')->constrained('users');$t->timestamps();});}public function down():void{Schema::dropIfExists('payments');}};
