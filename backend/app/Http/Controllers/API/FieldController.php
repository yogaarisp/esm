<?php

namespace App\Http\Controllers\API;

use App\Http\Controllers\Controller;
use App\Models\Field;
use Illuminate\Http\Request;

class FieldController extends Controller
{
    public function index(Request $request)
    {
        $query = Field::with('location');

        if ($request->filled('location_id')) {
            $query->where('location_id', $request->location_id);
        }

        if ($request->filled('status')) {
            $query->where('status', $request->status);
        }

        $fields = $query->orderBy('name')->paginate($request->get('per_page', 50));

        return response()->json([
            'success' => true,
            'data'    => $fields,
        ]);
    }

    public function store(Request $request)
    {
        $validated = $request->validate([
            'location_id' => 'required|exists:locations,id',
            'name'        => 'required|string|max:255',
            'description' => 'nullable|string',
            'status'      => 'nullable|in:active,inactive',
        ]);

        $field = Field::create($validated);
        $field->load('location');

        return response()->json([
            'success' => true,
            'message' => 'Lapangan berhasil ditambahkan.',
            'data'    => $field,
        ], 201);
    }

    public function show(Field $field)
    {
        $field->load('location');

        return response()->json([
            'success' => true,
            'data'    => $field,
        ]);
    }

    public function update(Request $request, Field $field)
    {
        $validated = $request->validate([
            'location_id' => 'sometimes|required|exists:locations,id',
            'name'        => 'sometimes|required|string|max:255',
            'description' => 'nullable|string',
            'status'      => 'nullable|in:active,inactive',
        ]);

        $field->update($validated);

        return response()->json([
            'success' => true,
            'message' => 'Lapangan berhasil diperbarui.',
            'data'    => $field->fresh(['location']),
        ]);
    }

    public function destroy(Field $field)
    {
        $field->delete();

        return response()->json([
            'success' => true,
            'message' => 'Lapangan berhasil dihapus.',
        ]);
    }
}
