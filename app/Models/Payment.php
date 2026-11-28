<?php
namespace App\Models; use Illuminate\Database\Eloquent\Model; class Payment extends Model {protected $fillable=['parking_session_id','amount','method','paid_at','user_id'];protected $casts=['paid_at'=>'datetime'];public function session(){return $this->belongsTo(ParkingSession::class,'parking_session_id');}public function user(){return $this->belongsTo(User::class);} }
