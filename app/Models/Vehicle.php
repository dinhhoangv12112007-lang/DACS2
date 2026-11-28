<?php
namespace App\Models;
use Illuminate\Database\Eloquent\Model;
class Vehicle extends Model { protected $fillable=['plate_number','vehicle_type','brand','color','owner_name','phone']; public function sessions(){return $this->hasMany(ParkingSession::class);} }
