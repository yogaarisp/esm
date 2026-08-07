<?php

namespace App\Http\Controllers\API;

use App\Http\Controllers\Controller;
use App\Models\Booking;
use App\Models\Invoice;
use App\Models\Payment;
use App\Models\ProjectTracking;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class DashboardController extends Controller
{
    public function index()
    {
        $today = now()->toDateString();
        $monthStart = now()->startOfMonth()->toDateString();
        $monthEnd   = now()->endOfMonth()->toDateString();

        // Summary cards
        $bookingToday = Booking::where('booking_date', $today)
            ->where('booking_status', '!=', Booking::STATUS_DIBATALKAN)
            ->count();

        $bookingMonth = Booking::whereBetween('booking_date', [$monthStart, $monthEnd])
            ->where('booking_status', '!=', Booking::STATUS_DIBATALKAN)
            ->count();

        $revenueMonth = Payment::whereBetween('payment_date', [$monthStart, $monthEnd])
            ->sum('amount');

        $outstanding = Invoice::where('status', '!=', Invoice::STATUS_LUNAS)
            ->sum('remaining_amount');

        $projectRunning = Booking::whereNotIn('booking_status', [
                Booking::STATUS_SELESAI,
                Booking::STATUS_DIBATALKAN,
                Booking::STATUS_DRAFT,
            ])
            ->where('booking_status', '!=', Booking::STATUS_MENUNGGU_KONFIRMASI)
            ->count();

        $projectDone = Booking::where('booking_status', Booking::STATUS_SELESAI)->count();

        // Today's schedule
        $todaySchedule = Booking::with(['customer', 'location', 'field', 'package'])
            ->where('booking_date', $today)
            ->where('booking_status', '!=', Booking::STATUS_DIBATALKAN)
            ->orderBy('start_time')
            ->get();

        // Upcoming schedule (next 7 days excluding today)
        $upcoming = Booking::with(['customer', 'location', 'field', 'package'])
            ->where('booking_date', '>', $today)
            ->where('booking_date', '<=', now()->addDays(7)->toDateString())
            ->where('booking_status', '!=', Booking::STATUS_DIBATALKAN)
            ->orderBy('booking_date')
            ->orderBy('start_time')
            ->limit(10)
            ->get();

        // Running projects with last tracking
        $runningProjects = Booking::with(['customer', 'latestTracking'])
            ->whereIn('booking_status', [
                Booking::STATUS_DIKONFIRMASI,
                Booking::STATUS_BERLANGSUNG,
            ])
            ->orderByDesc('booking_date')
            ->limit(10)
            ->get();

        return response()->json([
            'success' => true,
            'data'    => [
                'summary' => [
                    'booking_today'   => $bookingToday,
                    'booking_month'   => $bookingMonth,
                    'revenue_month'   => $revenueMonth,
                    'outstanding'     => $outstanding,
                    'project_running' => $projectRunning,
                    'project_done'    => $projectDone,
                ],
                'today_schedule'    => $todaySchedule,
                'upcoming_schedule' => $upcoming,
                'running_projects'  => $runningProjects,
            ],
        ]);
    }
}
