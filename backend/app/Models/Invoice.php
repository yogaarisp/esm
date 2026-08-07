<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Invoice extends Model
{
    use HasFactory;

    protected $fillable = [
        'invoice_number',
        'booking_id',
        'customer_id',
        'invoice_date',
        'due_date',
        'subtotal',
        'discount',
        'total',
        'paid_amount',
        'remaining_amount',
        'status',
        'notes',
    ];

    protected function casts(): array
    {
        return [
            'invoice_date'     => 'date',
            'due_date'         => 'date',
            'subtotal'         => 'decimal:2',
            'discount'         => 'decimal:2',
            'total'            => 'decimal:2',
            'paid_amount'      => 'decimal:2',
            'remaining_amount' => 'decimal:2',
        ];
    }

    // Status constants
    const STATUS_BELUM_BAYAR = 'belum_bayar';
    const STATUS_DP          = 'dp';
    const STATUS_LUNAS       = 'lunas';

    public function booking()
    {
        return $this->belongsTo(Booking::class);
    }

    public function customer()
    {
        return $this->belongsTo(Customer::class);
    }

    public function payments()
    {
        return $this->hasMany(Payment::class)->orderBy('payment_date', 'asc');
    }

    /**
     * Recalculate paid_amount and remaining_amount from payment history.
     * Payment status is derived from amounts — not stored independently.
     */
    public function recalculate(): void
    {
        $paid = $this->payments()->sum('amount');
        $remaining = $this->total - $paid;

        if ($paid <= 0) {
            $status = self::STATUS_BELUM_BAYAR;
        } elseif ($paid < $this->total) {
            $status = self::STATUS_DP;
        } else {
            $status = self::STATUS_LUNAS;
        }

        $this->update([
            'paid_amount'      => $paid,
            'remaining_amount' => max(0, $remaining),
            'status'           => $status,
        ]);

        // Sync booking payment status
        $this->booking->update(['payment_status' => $status]);
    }

    /**
     * Generate unique invoice number: INV-YYYYMMDD-XXX
     */
    public static function generateNumber(): string
    {
        $prefix = 'INV-' . now()->format('Ymd') . '-';
        $lastToday = static::where('invoice_number', 'like', $prefix . '%')
            ->orderByDesc('id')
            ->first();
        $seq = $lastToday ? ((int) substr($lastToday->invoice_number, -3)) + 1 : 1;
        return $prefix . str_pad($seq, 3, '0', STR_PAD_LEFT);
    }
}
