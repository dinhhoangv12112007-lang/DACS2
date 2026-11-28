<?php
namespace App\Models;
use Illuminate\Database\Eloquent\Model;
class ParkingSlot extends Model { protected $fillable=['parking_lot_id','code','floor','zone','vehicle_type','status']; public function lot(){return $this->belongsTo(ParkingLot::class,'parking_lot_id');} public function sessions(){return $this->hasMany(ParkingSession::class);} }
