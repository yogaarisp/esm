<?php

namespace App\Http\Controllers\API;

use App\Exceptions\ScheduleConflictException;
use App\Http\Controllers\Controller;
use App\Models\Booking;
use App\Services\BookingService;
use Illuminate\Http\Request;

class BookingController extends Controller
{
    public function __construct(private BookingService $bookingService) {}

    public function index(Request $request)
    {
        $query = Booking::with(['customer', 'location', 'field', 'package', 'invoice']);

        if ($request->filled('customer_id')) {
            $query->where('customer_id', $request->customer_id);
        }

        if ($request->filled('location_id')) {
            $query->where('location_id', $request->location_id);
        }

        if ($request->filled('field_id')) {
            $query->where('field_id', $request->field_id);
        }

        if ($request->filled('booking_status')) {
            $query->where('booking_status', $request->booking_status);
        }

        if ($request->filled('payment_status')) {
            $query->where('payment_status', $request->payment_status);
        }

        if ($request->filled('date_from')) {
            $query->where('booking_date', '>=', $request->date_from);
        }

        if ($request->filled('date_to')) {
            $query->where('booking_date', '<=', $request->date_to);
        }

        if ($request->filled('search')) {
            $search = $request->search;
            $query->where(function ($q) use ($search) {
                $q->where('booking_number', 'like', "%{$search}%")
                  ->orWhere('event_name', 'like', "%{$search}%")
                  ->orWhereHas('customer', fn($cq) => $cq->where('name', 'like', "%{$search}%"));
            });
        }

        $bookings = $query->orderByDesc('booking_date')
                          ->orderByDesc('start_time')
                          ->paginate($request->get('per_page', 15));

        return response()->json([
            'success' => true,
            'data'    => $bookings,
        ]);
    }

    /**
     * Check schedule conflict (used by frontend in real-time)
     */
    public function checkConflict(Request $request)
    {
        $request->validate([
            'field_id'           => 'required|exists:fields,id',
            'booking_date'       => 'required|date',
            'start_time'         => 'required|date_format:H:i',
            'end_time'           => 'required|date_format:H:i|after:start_time',
            'exclude_booking_id' => 'nullable|exists:bookings,id',
        ]);

        $result = $this->bookingService->checkConflict(
            $request->field_id,
            $request->booking_date,
            $request->start_time,
            $request->end_time,
            $request->exclude_booking_id
        );

        return response()->json([
            'success'              => true,
            'data'                 => [
                'has_conflict'         => $result['has_conflict'],
                'conflicting_bookings' => $result['conflicting_bookings']->map(fn($b) => [
                    'id'           => $b->id,
                    'booking_number' => $b->booking_number,
                    'event_name'   => $b->event_name,
                    'booking_date' => $b->booking_date->format('d M Y'),
                    'start_time'   => $b->start_time,
                    'end_time'     => $b->end_time,
                    'customer'     => $b->customer?->name,
                ]),
            ],
        ]);
    }

    public function store(Request $request)
    {
        $validated = $request->validate([
            'customer_id'    => 'required|exists:customers,id',
            'location_id'    => 'required|exists:locations,id',
            'field_id'       => 'required|exists:fields,id',
            'package_id'     => 'required|exists:service_packages,id',
            'event_name'     => 'required|string|max:255',
            'booking_date'   => 'required|date',
            'start_time'     => 'required|date_format:H:i',
            'end_time'       => 'required|date_format:H:i|after:start_time',
            'subtotal'       => 'required|numeric|min:0',
            'discount'       => 'nullable|numeric|min:0',
            'booking_status' => 'nullable|in:draft,menunggu_konfirmasi,dikonfirmasi',
            'notes'          => 'nullable|string',
        ]);

        try {
            $booking = $this->bookingService->createBooking($validated, $request->user()->id);

            // Auto-confirm if status is dikonfirmasi
            if (($validated['booking_status'] ?? '') === Booking::STATUS_DIKONFIRMASI) {
                $booking = $this->bookingService->confirmBooking($booking, $request->user()->id);
            }

            $booking->load(['customer', 'location', 'field', 'package', 'invoice']);

            return response()->json([
                'success' => true,
                'message' => 'Booking berhasil dibuat.',
                'data'    => $booking,
            ], 201);
        } catch (ScheduleConflictException $e) {
            return response()->json([
                'success' => false,
                'message' => $e->getMessage(),
                'errors'  => [
                    'conflict' => $e->getConflictingBookings()->map(fn($b) => [
                        'booking_number' => $b->booking_number,
                        'event_name'     => $b->event_name,
                        'booking_date'   => $b->booking_date->format('d M Y'),
                        'start_time'     => $b->start_time,
                        'end_time'       => $b->end_time,
                    ]),
                ],
            ], 422);
        }
    }

    public function show(Booking $booking)
    {
        $booking->load([
            'customer',
            'location',
            'field',
            'package',
            'invoice.payments.recordedBy',
            'projectTrackings.createdBy',
            'videoResults',
        ]);

        return response()->json([
            'success' => true,
            'data'    => $booking,
        ]);
    }

    public function update(Request $request, Booking $booking)
    {
        // Cannot edit cancelled or completed bookings
        if (in_array($booking->booking_status, [Booking::STATUS_SELESAI, Booking::STATUS_DIBATALKAN])) {
            return response()->json([
                'success' => false,
                'message' => 'Booking yang sudah selesai atau dibatalkan tidak dapat diubah.',
            ], 422);
        }

        $validated = $request->validate([
            'customer_id'    => 'sometimes|required|exists:customers,id',
            'location_id'    => 'sometimes|required|exists:locations,id',
            'field_id'       => 'sometimes|required|exists:fields,id',
            'package_id'     => 'sometimes|required|exists:service_packages,id',
            'event_name'     => 'sometimes|required|string|max:255',
            'booking_date'   => 'sometimes|required|date',
            'start_time'     => 'sometimes|required|date_format:H:i',
            'end_time'       => 'sometimes|required|date_format:H:i|after:start_time',
            'subtotal'       => 'sometimes|required|numeric|min:0',
            'discount'       => 'nullable|numeric|min:0',
            'booking_status' => 'nullable|in:draft,menunggu_konfirmasi,dikonfirmasi,berlangsung,selesai,dibatalkan',
            'notes'          => 'nullable|string',
        ]);

        // Recalculate total if prices changed
        if (isset($validated['subtotal']) || isset($validated['discount'])) {
            $subtotal = $validated['subtotal'] ?? $booking->subtotal;
            $discount = $validated['discount'] ?? $booking->discount;
            $validated['total'] = $subtotal - $discount;
        }

        // Check conflict if schedule changed
        $fieldId     = $validated['field_id']     ?? $booking->field_id;
        $date        = $validated['booking_date'] ?? $booking->booking_date->toDateString();
        $startTime   = $validated['start_time']   ?? $booking->start_time;
        $endTime     = $validated['end_time']      ?? $booking->end_time;

        if (isset($validated['field_id']) || isset($validated['booking_date']) ||
            isset($validated['start_time']) || isset($validated['end_time'])) {
            try {
                $conflict = $this->bookingService->checkConflict($fieldId, $date, $startTime, $endTime, $booking->id);
                if ($conflict['has_conflict']) {
                    throw new ScheduleConflictException('Jadwal bentrok.', $conflict['conflicting_bookings']);
                }
            } catch (ScheduleConflictException $e) {
                return response()->json([
                    'success' => false,
                    'message' => $e->getMessage(),
                    'errors'  => ['conflict' => $e->getConflictingBookings()],
                ], 422);
            }
        }

        $oldStatus = $booking->booking_status;
        $booking->update($validated);

        // Auto-confirm if status changed to dikonfirmasi
        if (isset($validated['booking_status']) &&
            $validated['booking_status'] === Booking::STATUS_DIKONFIRMASI &&
            $oldStatus !== Booking::STATUS_DIKONFIRMASI) {
            $this->bookingService->confirmBooking($booking, $request->user()->id);
        }

        $booking->load(['customer', 'location', 'field', 'package', 'invoice']);

        return response()->json([
            'success' => true,
            'message' => 'Booking berhasil diperbarui.',
            'data'    => $booking,
        ]);
    }

    public function destroy(Booking $booking)
    {
        if (in_array($booking->booking_status, [Booking::STATUS_BERLANGSUNG, Booking::STATUS_SELESAI])) {
            return response()->json([
                'success' => false,
                'message' => 'Booking yang sedang berlangsung atau sudah selesai tidak dapat dihapus.',
            ], 422);
        }

        $booking->update(['booking_status' => Booking::STATUS_DIBATALKAN]);

        return response()->json([
            'success' => true,
            'message' => 'Booking berhasil dibatalkan.',
        ]);
    }

    /**
     * Calendar view - return bookings for a date range
     */
    public function calendar(Request $request)
    {
        $request->validate([
            'date_from' => 'required|date',
            'date_to'   => 'required|date|after_or_equal:date_from',
        ]);

        $bookings = Booking::with(['customer', 'location', 'field', 'package'])
            ->where('booking_date', '>=', $request->date_from)
            ->where('booking_date', '<=', $request->date_to)
            ->where('booking_status', '!=', Booking::STATUS_DIBATALKAN)
            ->orderBy('booking_date')
            ->orderBy('start_time')
            ->get();

        return response()->json([
            'success' => true,
            'data'    => $bookings,
        ]);
    }
}
