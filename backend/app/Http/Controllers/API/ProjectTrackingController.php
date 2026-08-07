<?php

namespace App\Http\Controllers\API;

use App\Http\Controllers\Controller;
use App\Models\Booking;
use App\Models\ProjectTracking;
use Illuminate\Http\Request;

class ProjectTrackingController extends Controller
{
    public function index(Booking $booking)
    {
        $trackings = $booking->projectTrackings()
            ->with('createdBy')
            ->orderBy('tracked_at', 'asc')
            ->get();

        return response()->json([
            'success' => true,
            'data'    => [
                'booking'   => $booking->only(['id', 'booking_number', 'event_name', 'booking_status']),
                'trackings' => $trackings,
                'timeline'  => $this->buildTimeline($trackings),
            ],
        ]);
    }

    public function store(Request $request, Booking $booking)
    {
        $validated = $request->validate([
            'status'     => 'required|string',
            'title'      => 'required|string|max:255',
            'notes'      => 'nullable|string',
            'tracked_at' => 'nullable|date',
        ]);

        $validated['booking_id'] = $booking->id;
        $validated['tracked_at'] = $validated['tracked_at'] ?? now();
        $validated['created_by'] = $request->user()->id;

        $tracking = ProjectTracking::create($validated);
        $tracking->load('createdBy');

        return response()->json([
            'success' => true,
            'message' => 'Status project berhasil diperbarui.',
            'data'    => $tracking,
        ], 201);
    }

    /**
     * Build visual timeline for frontend consumption.
     * Maps ordered statuses against actual recorded trackings.
     */
    private function buildTimeline($trackings): array
    {
        $orderedStatuses = ProjectTracking::orderedStatuses();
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
                'record_id'  => $record?->id,
            ];
        }

        return $timeline;
    }
}
