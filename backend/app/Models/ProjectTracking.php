<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class ProjectTracking extends Model
{
    use HasFactory;

    protected $fillable = [
        'booking_id',
        'status',
        'title',
        'notes',
        'tracked_at',
        'created_by',
    ];

    protected function casts(): array
    {
        return [
            'tracked_at' => 'datetime',
        ];
    }

    // Status constants - ordered timeline
    const STATUS_BOOKING_DIKONFIRMASI = 'booking_dikonfirmasi';
    const STATUS_SHOOTING_BERLANGSUNG = 'shooting_berlangsung';
    const STATUS_SHOOTING_SELESAI     = 'shooting_selesai';
    const STATUS_PROSES_EDITING       = 'proses_editing';
    const STATUS_REVIEW_INTERNAL      = 'review_internal';
    const STATUS_UPLOAD_HASIL         = 'upload_hasil';
    const STATUS_SELESAI              = 'selesai';

    public static function orderedStatuses(): array
    {
        return [
            self::STATUS_BOOKING_DIKONFIRMASI => 'Booking Dikonfirmasi',
            self::STATUS_SHOOTING_BERLANGSUNG => 'Shooting Berlangsung',
            self::STATUS_SHOOTING_SELESAI     => 'Shooting Selesai',
            self::STATUS_PROSES_EDITING       => 'Proses Editing',
            self::STATUS_REVIEW_INTERNAL      => 'Review Internal',
            self::STATUS_UPLOAD_HASIL         => 'Upload Hasil',
            self::STATUS_SELESAI              => 'Selesai / Terkirim',
        ];
    }

    public function booking()
    {
        return $this->belongsTo(Booking::class);
    }

    public function createdBy()
    {
        return $this->belongsTo(User::class, 'created_by');
    }
}
