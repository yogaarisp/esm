<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Payment extends Model
{
    use HasFactory;

    protected $fillable = [
        'invoice_id',
        'amount',
        'payment_date',
        'payment_method',
        'reference_number',
        'notes',
        'recorded_by',
    ];

    protected function casts(): array
    {
        return [
            'payment_date' => 'date',
            'amount'       => 'decimal:2',
        ];
    }

    const METHOD_CASH     = 'cash';
    const METHOD_TRANSFER = 'transfer';
    const METHOD_EWALLET  = 'e_wallet';
    const METHOD_OTHER    = 'other';

    public static function methods(): array
    {
        return [
            self::METHOD_CASH     => 'Cash',
            self::METHOD_TRANSFER => 'Transfer',
            self::METHOD_EWALLET  => 'E-Wallet',
            self::METHOD_OTHER    => 'Lainnya',
        ];
    }

    public function invoice()
    {
        return $this->belongsTo(Invoice::class);
    }

    public function recordedBy()
    {
        return $this->belongsTo(User::class, 'recorded_by');
    }
}
