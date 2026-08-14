<?php

namespace App\Services;

use App\Models\Booking;
use App\Models\Invoice;
use App\Models\ProjectTracking;
use Illuminate\Support\Facades\DB;

class BookingService
{
    /**
     * Check if a booking would conflict with existing bookings.
     * Conflict: same field, same date, overlapping time.
     * Cancelled bookings are excluded.
     *
     * @param int $fieldId
     * @param string $bookingDate  Y-m-d
     * @param string $startTime   H:i or H:i:s
     * @param string $endTime     H:i or H:i:s
     * @param int|null $excludeBookingId  ID to exclude (for updates)
     * @return array  ['has_conflict' => bool, 'conflicting_bookings' => Collection]
     */
    public function checkConflict(
        int $fieldId,
        string $bookingDate,
        string $startTime,
        string $endTime,
        ?int $excludeBookingId = null
    ): array {
        // Normalise to HH:MM:SS for consistent MySQL TIME comparison
        $startTime = strlen($startTime) === 5 ? $startTime . ':00' : $startTime;
        $endTime   = strlen($endTime)   === 5 ? $endTime   . ':00' : $endTime;

        $query = Booking::where('field_id', $fieldId)
            ->where('booking_date', $bookingDate)
            ->where('booking_status', '!=', Booking::STATUS_DIBATALKAN)
            ->where(function ($q) use ($startTime, $endTime) {
                // Overlap: existing.start < new.end AND existing.end > new.start
                $q->where('start_time', '<', $endTime)
                  ->where('end_time', '>', $startTime);
            });

        if ($excludeBookingId) {
            $query->where('id', '!=', $excludeBookingId);
        }

        $conflicting = $query->with(['customer', 'field.location'])->get();

        return [
            'has_conflict'         => $conflicting->isNotEmpty(),
            'conflicting_bookings' => $conflicting,
        ];
    }

    /**
     * Create a new booking with invoice inside a transaction.
     */
    public function createBooking(array $data, ?int $adminUserId = null): Booking
    {
        return DB::transaction(function () use ($data, $adminUserId) {
            // Validate conflict
            $conflict = $this->checkConflict(
                $data['field_id'],
                $data['booking_date'],
                $data['start_time'],
                $data['end_time']
            );

            if ($conflict['has_conflict']) {
                throw new \App\Exceptions\ScheduleConflictException(
                    'Jadwal bentrok dengan booking yang sudah ada.',
                    $conflict['conflicting_bookings']
                );
            }

            // Calculate price
            $subtotal   = $data['subtotal'] ?? 0;
            $discount   = $data['discount'] ?? 0;
            $data['discount'] = $discount;
            $total      = $subtotal - $discount;
            $data['total'] = $total;

            $data['booking_number'] = Booking::generateNumber();
            $data['booking_status'] = $data['booking_status'] ?? Booking::STATUS_MENUNGGU_KONFIRMASI;
            $data['payment_status'] = Booking::PAYMENT_BELUM_BAYAR;

            $booking = Booking::create($data);

            return $booking;
        });
    }

    /**
     * Confirm a booking: change status to dikonfirmasi and auto-create invoice + first tracking.
     */
    public function confirmBooking(Booking $booking, ?int $adminUserId = null): Booking
    {
        return DB::transaction(function () use ($booking, $adminUserId) {
            $booking->update(['booking_status' => Booking::STATUS_DIKONFIRMASI]);

            // Auto-create invoice if not exists
            if (!$booking->invoice) {
                Invoice::create([
                    'invoice_number'   => Invoice::generateNumber(),
                    'booking_id'       => $booking->id,
                    'customer_id'      => $booking->customer_id,
                    'invoice_date'     => now()->toDateString(),
                    'due_date'         => now()->addDays(7)->toDateString(),
                    'subtotal'         => $booking->subtotal,
                    'discount'         => $booking->discount ?? 0,
                    'total'            => $booking->total,
                    'paid_amount'      => 0,
                    'remaining_amount' => $booking->total,
                    'status'           => Invoice::STATUS_BELUM_BAYAR,
                ]);
            }

            // Add first tracking
            if ($booking->projectTrackings()->count() === 0) {
                ProjectTracking::create([
                    'booking_id' => $booking->id,
                    'status'     => ProjectTracking::STATUS_BOOKING_DIKONFIRMASI,
                    'title'      => 'Booking Dikonfirmasi',
                    'notes'      => 'Booking telah dikonfirmasi.',
                    'tracked_at' => now(),
                    'created_by' => $adminUserId,
                ]);
            }

            return $booking->fresh(['invoice', 'projectTrackings']);
        });
    }

    /**
     * Update booking status.
     */
    public function updateStatus(Booking $booking, string $status, ?int $adminUserId = null): Booking
    {
        return DB::transaction(function () use ($booking, $status, $adminUserId) {
            $booking->update(['booking_status' => $status]);

            if ($status === Booking::STATUS_DIKONFIRMASI) {
                $this->confirmBooking($booking, $adminUserId);
            }

            return $booking->fresh();
        });
    }
}
