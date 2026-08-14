<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;

class ServiceType extends Model
{
    use HasFactory, SoftDeletes;

    protected $fillable = [
        'name',
        'description',
        'status',
        'sort_order',
    ];

    /**
     * Packages yang menggunakan service type ini.
     */
    public function packages()
    {
        return $this->hasMany(ServicePackage::class, 'service_type', 'name');
    }
}
