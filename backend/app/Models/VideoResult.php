<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class VideoResult extends Model
{
    use HasFactory;

    protected $fillable = [
        'booking_id',
        'title',
        'description',
        'platform',
        'url',
        'thumbnail_url',
        'status',
        'uploaded_at',
        'delivered_at',
        'notes',
    ];

    protected function casts(): array
    {
        return [
            'uploaded_at'  => 'datetime',
            'delivered_at' => 'datetime',
        ];
    }

    const PLATFORM_GOOGLE_DRIVE = 'google_drive';
    const PLATFORM_YOUTUBE      = 'youtube';
    const PLATFORM_OTHER        = 'other';

    const STATUS_DRAFT     = 'draft';
    const STATUS_READY     = 'ready';
    const STATUS_DELIVERED = 'delivered';

    public static function platforms(): array
    {
        return [
            self::PLATFORM_GOOGLE_DRIVE => 'Google Drive',
            self::PLATFORM_YOUTUBE      => 'YouTube',
            self::PLATFORM_OTHER        => 'Lainnya',
        ];
    }

    public function booking()
    {
        return $this->belongsTo(Booking::class);
    }
}
