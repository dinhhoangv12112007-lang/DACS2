<?php
namespace App\Models;
use Illuminate\Database\Eloquent\Model;
class ParkingSession extends Model { protected $fillable=['vehicle_id','parking_slot_id','entry_at','exit_at','fee','status']; protected $casts=['entry_at'=>'datetime','exit_at'=>'datetime']; public function vehicle(){return $this->belongsTo(Vehicle::class);} public function slot(){return $this->belongsTo(ParkingSlot::class,'parking_slot_id');} public function payment(){return $this->hasOne(Payment::class);} }
