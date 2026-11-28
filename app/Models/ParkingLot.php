<?php
namespace App\Models;
use Illuminate\Database\Eloquent\Model;
class ParkingLot extends Model { protected $fillable=['code','name','address','capacity','status']; public function slots(){return $this->hasMany(ParkingSlot::class);} }
