<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Booking extends Model
{
    use HasFactory;

    protected $fillable = [
        'booking_number',
        'customer_id',
        'location_id',
        'field_id',
        'package_id',
        'event_name',
        'booking_date',
        'start_time',
        'end_time',
        'subtotal',
        'discount',
        'total',
        'booking_status',
        'payment_status',
        'notes',
    ];

    protected function casts(): array
    {
        return [
            'booking_date' => 'date',
            'subtotal'     => 'decimal:2',
            'discount'     => 'decimal:2',
            'total'        => 'decimal:2',
        ];
    }

    // Status constants
    const STATUS_DRAFT               = 'draft';
    const STATUS_MENUNGGU_KONFIRMASI = 'menunggu_konfirmasi';
    const STATUS_DIKONFIRMASI        = 'dikonfirmasi';
    const STATUS_BERLANGSUNG         = 'berlangsung';
    const STATUS_SELESAI             = 'selesai';
    const STATUS_DIBATALKAN          = 'dibatalkan';

    // Payment status
    const PAYMENT_BELUM_BAYAR = 'belum_bayar';
    const PAYMENT_DP          = 'dp';
    const PAYMENT_LUNAS       = 'lunas';

    public static function statuses(): array
    {
        return [
            self::STATUS_DRAFT               => 'Draft',
            self::STATUS_MENUNGGU_KONFIRMASI  => 'Menunggu Konfirmasi',
            self::STATUS_DIKONFIRMASI         => 'Dikonfirmasi',
            self::STATUS_BERLANGSUNG          => 'Berlangsung',
            self::STATUS_SELESAI              => 'Selesai',
            self::STATUS_DIBATALKAN           => 'Dibatalkan',
        ];
    }

    public function customer()
    {
        return $this->belongsTo(Customer::class);
    }

    public function location()
    {
        return $this->belongsTo(Location::class);
    }

    public function field()
    {
        return $this->belongsTo(Field::class);
    }

    public function package()
    {
        return $this->belongsTo(ServicePackage::class, 'package_id');
    }

    public function invoice()
    {
        return $this->hasOne(Invoice::class);
    }

    public function projectTrackings()
    {
        return $this->hasMany(ProjectTracking::class)->orderBy('tracked_at', 'asc');
    }

    public function videoResults()
    {
        return $this->hasMany(VideoResult::class);
    }

    public function latestTracking()
    {
        return $this->hasOne(ProjectTracking::class)->latestOfMany('tracked_at');
    }

    /**
     * Generate unique booking number: BKG-YYYYMMDD-XXX
     */
    public static function generateNumber(): string
    {
        $prefix = 'BKG-' . now()->format('Ymd') . '-';
        $lastToday = static::where('booking_number', 'like', $prefix . '%')
            ->orderByDesc('id')
            ->first();
        $seq = $lastToday ? ((int) substr($lastToday->booking_number, -3)) + 1 : 1;
        return $prefix . str_pad($seq, 3, '0', STR_PAD_LEFT);
    }
}
