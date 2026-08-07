<?php

namespace App\Http\Controllers\API;

use App\Http\Controllers\Controller;
use App\Models\Booking;
use App\Models\VideoResult;
use Illuminate\Http\Request;

class VideoResultController extends Controller
{
    public function index(Booking $booking)
    {
        $results = $booking->videoResults()->orderByDesc('uploaded_at')->get();

        return response()->json([
            'success' => true,
            'data'    => $results,
        ]);
    }

    public function store(Request $request, Booking $booking)
    {
        $validated = $request->validate([
            'title'         => 'required|string|max:255',
            'description'   => 'nullable|string',
            'platform'      => 'required|in:google_drive,youtube,other',
            'url'           => 'required|url',
            'thumbnail_url' => 'nullable|url',
            'status'        => 'nullable|in:draft,ready,delivered',
            'notes'         => 'nullable|string',
        ]);

        $validated['booking_id']  = $booking->id;
        $validated['uploaded_at'] = now();
        if (($validated['status'] ?? '') === VideoResult::STATUS_DELIVERED) {
            $validated['delivered_at'] = now();
        }

        $result = VideoResult::create($validated);

        return response()->json([
            'success' => true,
            'message' => 'Hasil video berhasil ditambahkan.',
            'data'    => $result,
        ], 201);
    }

    public function update(Request $request, Booking $booking, VideoResult $videoResult)
    {
        // Ensure result belongs to this booking
        if ($videoResult->booking_id !== $booking->id) {
            return response()->json(['success' => false, 'message' => 'Tidak ditemukan.'], 404);
        }

        $validated = $request->validate([
            'title'         => 'sometimes|required|string|max:255',
            'description'   => 'nullable|string',
            'platform'      => 'sometimes|required|in:google_drive,youtube,other',
            'url'           => 'sometimes|required|url',
            'thumbnail_url' => 'nullable|url',
            'status'        => 'nullable|in:draft,ready,delivered',
            'notes'         => 'nullable|string',
        ]);

        // Set delivered_at when status changes to delivered
        if (isset($validated['status']) && $validated['status'] === VideoResult::STATUS_DELIVERED
            && $videoResult->status !== VideoResult::STATUS_DELIVERED) {
            $validated['delivered_at'] = now();
        }

        $videoResult->update($validated);

        return response()->json([
            'success' => true,
            'message' => 'Hasil video berhasil diperbarui.',
            'data'    => $videoResult->fresh(),
        ]);
    }

    public function destroy(Booking $booking, VideoResult $videoResult)
    {
        if ($videoResult->booking_id !== $booking->id) {
            return response()->json(['success' => false, 'message' => 'Tidak ditemukan.'], 404);
        }

        $videoResult->delete();

        return response()->json([
            'success' => true,
            'message' => 'Hasil video berhasil dihapus.',
        ]);
    }

    /**
     * Generate copy message for customer notification
     */
    public function copyMessage(Booking $booking)
    {
        $booking->load(['customer', 'videoResults']);
        $results = $booking->videoResults->where('status', VideoResult::STATUS_READY)
                           ->merge($booking->videoResults->where('status', VideoResult::STATUS_DELIVERED));

        $urlList = $results->map(fn($r) => "• {$r->title}: {$r->url}")->implode("\n");

        $message = "Halo {$booking->customer->name},\n\n"
            . "Terima kasih telah menggunakan jasa Enway Sport.\n\n"
            . "Video untuk event \"{$booking->event_name}\" sudah selesai dan dapat diakses melalui:\n\n"
            . ($urlList ?: '(Belum ada link tersedia)')
            . "\n\nTerima kasih.\nEnway Sport";

        return response()->json([
            'success' => true,
            'data'    => ['message' => $message],
        ]);
    }
}
