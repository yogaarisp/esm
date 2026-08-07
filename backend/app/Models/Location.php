<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;

class Location extends Model
{
    use HasFactory, SoftDeletes;

    protected $fillable = [
        'name',
        'address',
        'description',
        'status',
    ];

    public function fields()
    {
        return $this->hasMany(Field::class);
    }

    public function activeFields()
    {
        return $this->hasMany(Field::class)->where('fields.status', 'active');
    }

    public function bookings()
    {
        return $this->hasMany(Booking::class);
    }
}
