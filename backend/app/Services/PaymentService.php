<?php

namespace App\Services;

use App\Models\Invoice;
use App\Models\Payment;
use Illuminate\Support\Facades\DB;

class PaymentService
{
    /**
     * Record a payment for an invoice inside a transaction.
     * Validates: amount > 0, won't cause negative balance.
     */
    public function recordPayment(Invoice $invoice, array $data, ?int $recordedBy = null): Payment
    {
        return DB::transaction(function () use ($invoice, $data, $recordedBy) {
            $amount = (float) $data['amount'];

            if ($amount <= 0) {
                throw new \InvalidArgumentException('Jumlah pembayaran harus lebih dari 0.');
            }

            // Check if payment would cause overpayment beyond total
            $currentPaid = $invoice->payments()->sum('amount');
            // We allow overpayment of up to 0 (i.e. max = total) as per business rule: Lunas jika paid >= total
            // No negative balance rule: new remaining = total - (currentPaid + amount) >= 0
            // Actually PRD says "Total payment tidak boleh menghasilkan saldo negatif" meaning
            // remaining should not go below 0 - i.e. payment should not exceed total
            if (($currentPaid + $amount) > $invoice->total) {
                throw new \InvalidArgumentException(
                    'Pembayaran melebihi total invoice. Sisa tagihan: Rp ' .
                    number_format($invoice->total - $currentPaid, 0, ',', '.')
                );
            }

            $payment = Payment::create([
                'invoice_id'       => $invoice->id,
                'amount'           => $amount,
                'payment_date'     => $data['payment_date'] ?? now()->toDateString(),
                'payment_method'   => $data['payment_method'],
                'reference_number' => $data['reference_number'] ?? null,
                'notes'            => $data['notes'] ?? null,
                'recorded_by'      => $recordedBy,
            ]);

            // Recalculate invoice totals
            $invoice->recalculate();

            return $payment;
        });
    }
}
