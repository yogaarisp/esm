<?php

namespace App\Http\Controllers\API;

use App\Http\Controllers\Controller;
use App\Models\Booking;
use App\Models\Invoice;
use App\Models\Payment;
use Illuminate\Http\Request;

class ReportController extends Controller
{
    public function bookings(Request $request)
    {
        $query = Booking::with(['customer', 'location', 'field', 'package']);

        $this->applyDateFilter($query, $request, 'booking_date');

        if ($request->filled('customer_id'))     $query->where('customer_id', $request->customer_id);
        if ($request->filled('location_id'))     $query->where('location_id', $request->location_id);
        if ($request->filled('package_id'))      $query->where('package_id', $request->package_id);
        if ($request->filled('booking_status'))  $query->where('booking_status', $request->booking_status);

        $bookings = $query->orderByDesc('booking_date')->paginate($request->get('per_page', 50));

        return response()->json(['success' => true, 'data' => $bookings]);
    }

    public function payments(Request $request)
    {
        $query = Payment::with(['invoice.customer', 'invoice.booking', 'recordedBy']);

        $this->applyDateFilter($query, $request, 'payment_date');

        if ($request->filled('payment_method')) $query->where('payment_method', $request->payment_method);
        if ($request->filled('payment_status')) {
            $query->whereHas('invoice', fn($q) => $q->where('status', $request->payment_status));
        }

        $payments = $query->orderByDesc('payment_date')->paginate($request->get('per_page', 50));

        // Totals
        $total = $query->sum('amount');

        return response()->json([
            'success' => true,
            'data'    => $payments,
            'meta'    => ['total_payments' => $total],
        ]);
    }

    public function revenue(Request $request)
    {
        $query = Invoice::query();

        $this->applyDateFilter($query, $request, 'invoice_date');

        $totalRevenue  = (clone $query)->sum('total');
        $totalPaid     = (clone $query)->sum('paid_amount');
        $totalOutstanding = (clone $query)->sum('remaining_amount');

        $byStatus = (clone $query)->selectRaw('status, COUNT(*) as count, SUM(total) as total')
            ->groupBy('status')
            ->get();

        return response()->json([
            'success' => true,
            'data'    => [
                'total_revenue'    => $totalRevenue,
                'total_paid'       => $totalPaid,
                'total_outstanding'=> $totalOutstanding,
                'by_status'        => $byStatus,
            ],
        ]);
    }

    public function projects(Request $request)
    {
        $query = Booking::query();

        $this->applyDateFilter($query, $request, 'booking_date');

        $total       = (clone $query)->where('booking_status', '!=', Booking::STATUS_DIBATALKAN)->count();
        $inProgress  = (clone $query)->whereIn('booking_status', [Booking::STATUS_DIKONFIRMASI, Booking::STATUS_BERLANGSUNG])->count();
        $completed   = (clone $query)->where('booking_status', Booking::STATUS_SELESAI)->count();
        $cancelled   = (clone $query)->where('booking_status', Booking::STATUS_DIBATALKAN)->count();

        return response()->json([
            'success' => true,
            'data'    => [
                'total'       => $total,
                'in_progress' => $inProgress,
                'completed'   => $completed,
                'cancelled'   => $cancelled,
            ],
        ]);
    }

    private function applyDateFilter($query, Request $request, string $column): void
    {
        if ($request->filled('date_from')) $query->where($column, '>=', $request->date_from);
        if ($request->filled('date_to'))   $query->where($column, '<=', $request->date_to);
    }
}
