<?php

namespace App\Http\Controllers\API;

use App\Http\Controllers\Controller;
use App\Models\Booking;
use App\Models\Customer;
use App\Models\Invoice;
use App\Models\VideoResult;
use Illuminate\Http\Request;

class CustomerPortalController extends Controller
{
    /**
     * Customer dashboard
     */
    public function dashboard(Request $request)
    {
        /** @var Customer $customer */
        $customer = $request->user();

        $activeBookings = Booking::with(['location', 'field', 'package'])
            ->where('customer_id', $customer->id)
            ->whereNotIn('booking_status', [Booking::STATUS_SELESAI, Booking::STATUS_DIBATALKAN])
            ->orderByDesc('booking_date')
            ->limit(5)
            ->get();

        $pendingPayments = Invoice::where('customer_id', $customer->id)
            ->where('status', '!=', Invoice::STATUS_LUNAS)
            ->with('booking')
            ->orderByDesc('invoice_date')
            ->limit(5)
            ->get();

        $recentResults = Booking::with(['videoResults' => fn($q) => $q->latest()])
            ->where('customer_id', $customer->id)
            ->whereHas('videoResults')
            ->orderByDesc('booking_date')
            ->limit(3)
            ->get();

        return response()->json([
            'success' => true,
            'data'    => [
                'active_bookings'  => $activeBookings,
                'pending_payments' => $pendingPayments,
                'recent_results'   => $recentResults,
            ],
        ]);
    }

    /**
     * Customer's bookings list
     */
    public function bookings(Request $request)
    {
        /** @var Customer $customer */
        $customer = $request->user();

        $bookings = Booking::with(['location', 'field', 'package', 'invoice'])
            ->where('customer_id', $customer->id)
            ->orderByDesc('booking_date')
            ->paginate($request->get('per_page', 10));

        return response()->json([
            'success' => true,
            'data'    => $bookings,
        ]);
    }

    /**
     * Customer's single booking detail
     * Authorization: customer can only see their own booking
     */
    public function bookingDetail(Request $request, Booking $booking)
    {
        /** @var Customer $customer */
        $customer = $request->user();

        if ($booking->customer_id !== $customer->id) {
            return response()->json(['success' => false, 'message' => 'Tidak ditemukan.'], 404);
        }

        $booking->load([
            'location',
            'field',
            'package',
            'invoice.payments',
            'projectTrackings.createdBy',
            'videoResults',
        ]);

        return response()->json([
            'success' => true,
            'data'    => $booking,
        ]);
    }

    /**
     * Customer's invoices
     */
    public function invoices(Request $request)
    {
        /** @var Customer $customer */
        $customer = $request->user();

        $invoices = Invoice::with(['booking', 'payments'])
            ->where('customer_id', $customer->id)
            ->orderByDesc('invoice_date')
            ->paginate($request->get('per_page', 10));

        return response()->json([
            'success' => true,
            'data'    => $invoices,
        ]);
    }

    /**
     * Customer's single invoice detail
     */
    public function invoiceDetail(Request $request, Invoice $invoice)
    {
        /** @var Customer $customer */
        $customer = $request->user();

        if ($invoice->customer_id !== $customer->id) {
            return response()->json(['success' => false, 'message' => 'Tidak ditemukan.'], 404);
        }

        $invoice->load(['booking.location', 'booking.field', 'booking.package', 'payments']);

        return response()->json([
            'success' => true,
            'data'    => $invoice,
        ]);
    }

    /**
     * Customer's project tracking
     */
    public function projectTracking(Request $request, Booking $booking)
    {
        /** @var Customer $customer */
        $customer = $request->user();

        if ($booking->customer_id !== $customer->id) {
            return response()->json(['success' => false, 'message' => 'Tidak ditemukan.'], 404);
        }

        $trackings = $booking->projectTrackings()->with('createdBy')->orderBy('tracked_at')->get();
        $controller = new ProjectTrackingController();

        // Build timeline using the same logic
        $timeline = $this->buildTimeline($trackings);

        return response()->json([
            'success' => true,
            'data'    => [
                'booking'   => $booking->only(['id', 'booking_number', 'event_name', 'booking_date', 'booking_status']),
                'trackings' => $trackings,
                'timeline'  => $timeline,
            ],
        ]);
    }

    /**
     * Customer's video results (only own bookings)
     */
    public function results(Request $request)
    {
        /** @var Customer $customer */
        $customer = $request->user();

        $results = VideoResult::whereHas('booking', fn($q) => $q->where('customer_id', $customer->id))
            ->with('booking')
            ->whereIn('status', [VideoResult::STATUS_READY, VideoResult::STATUS_DELIVERED])
            ->orderByDesc('uploaded_at')
            ->paginate($request->get('per_page', 10));

        return response()->json([
            'success' => true,
            'data'    => $results,
        ]);
    }

    private function buildTimeline($trackings): array
    {
        $orderedStatuses = \App\Models\ProjectTracking::orderedStatuses();
        $recordedStatuses = $trackings->pluck('status')->toArray();

        $lastRecordedIndex = -1;
        foreach (array_keys($orderedStatuses) as $idx => $status) {
            if (in_array($status, $recordedStatuses)) {
                $lastRecordedIndex = $idx;
            }
        }

        $timeline = [];
        foreach (array_keys($orderedStatuses) as $idx => $status) {
            $record = $trackings->where('status', $status)->last();

            if ($idx < $lastRecordedIndex) {
                $state = 'completed';
            } elseif ($idx === $lastRecordedIndex) {
                $state = 'active';
            } else {
                $state = 'pending';
            }

            $timeline[] = [
                'status'     => $status,
                'title'      => $orderedStatuses[$status],
                'state'      => $state,
                'tracked_at' => $record?->tracked_at,
                'notes'      => $record?->notes,
                'created_by' => $record?->createdBy?->name,
            ];
        }

        return $timeline;
    }
}
