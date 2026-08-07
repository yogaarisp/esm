<?php

namespace App\Http\Controllers\API;

use App\Http\Controllers\Controller;
use App\Models\Location;
use Illuminate\Http\Request;

class LocationController extends Controller
{
    public function index(Request $request)
    {
        $query = Location::with('activeFields');

        if ($request->filled('status')) {
            $query->where('status', $request->status);
        }

        if ($request->filled('search')) {
            $query->where('name', 'like', '%' . $request->search . '%');
        }

        $locations = $query->orderBy('name')->paginate($request->get('per_page', 50));

        return response()->json([
            'success' => true,
            'data'    => $locations,
        ]);
    }

    public function store(Request $request)
    {
        $validated = $request->validate([
            'name'        => 'required|string|max:255',
            'address'     => 'nullable|string',
            'description' => 'nullable|string',
            'status'      => 'nullable|in:active,inactive',
        ]);

        $location = Location::create($validated);

        return response()->json([
            'success' => true,
            'message' => 'Lokasi berhasil ditambahkan.',
            'data'    => $location,
        ], 201);
    }

    public function show(Location $location)
    {
        $location->load('fields');

        return response()->json([
            'success' => true,
            'data'    => $location,
        ]);
    }

    public function update(Request $request, Location $location)
    {
        $validated = $request->validate([
            'name'        => 'sometimes|required|string|max:255',
            'address'     => 'nullable|string',
            'description' => 'nullable|string',
            'status'      => 'nullable|in:active,inactive',
        ]);

        $location->update($validated);

        return response()->json([
            'success' => true,
            'message' => 'Lokasi berhasil diperbarui.',
            'data'    => $location->fresh(['fields']),
        ]);
    }

    public function destroy(Location $location)
    {
        $location->delete();

        return response()->json([
            'success' => true,
            'message' => 'Lokasi berhasil dihapus.',
        ]);
    }
}
