<?php

namespace App\Http\Controllers\API;

use App\Http\Controllers\Controller;
use App\Models\ServiceType;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class ServiceTypeController extends Controller
{
    public function index(Request $request)
    {
        $query = ServiceType::query();

        if ($request->filled('status')) {
            $query->where('status', $request->status);
        }

        if ($request->filled('search')) {
            $query->where('name', 'like', '%' . $request->search . '%');
        }

        $serviceTypes = $query
            ->orderBy('sort_order')
            ->orderBy('name')
            ->paginate($request->get('per_page', 50));

        return response()->json([
            'success' => true,
            'data'    => $serviceTypes,
        ]);
    }

    public function store(Request $request)
    {
        $validated = $request->validate([
            'name'        => 'required|string|max:100|unique:service_types,name',
            'description' => 'nullable|string',
            'status'      => 'nullable|in:active,inactive',
            'sort_order'  => 'nullable|integer|min:0',
        ]);

        $serviceType = ServiceType::create($validated);

        return response()->json([
            'success' => true,
            'message' => 'Jenis layanan berhasil ditambahkan.',
            'data'    => $serviceType,
        ], 201);
    }

    public function show(ServiceType $serviceType)
    {
        $serviceType->load('packages');

        return response()->json([
            'success' => true,
            'data'    => $serviceType,
        ]);
    }

    public function update(Request $request, ServiceType $serviceType)
    {
        $validated = $request->validate([
            'name'        => [
                'sometimes', 'required', 'string', 'max:100',
                Rule::unique('service_types', 'name')->ignore($serviceType->id),
            ],
            'description' => 'nullable|string',
            'status'      => 'nullable|in:active,inactive',
            'sort_order'  => 'nullable|integer|min:0',
        ]);

        $oldName = $serviceType->name;
        $serviceType->update($validated);

        // Jika nama berubah, update semua paket yang menggunakan nama lama
        if (isset($validated['name']) && $validated['name'] !== $oldName) {
            \App\Models\ServicePackage::where('service_type', $oldName)
                ->update(['service_type' => $validated['name']]);
        }

        return response()->json([
            'success' => true,
            'message' => 'Jenis layanan berhasil diperbarui.',
            'data'    => $serviceType->fresh(),
        ]);
    }

    public function destroy(ServiceType $serviceType)
    {
        // Cek apakah masih dipakai oleh paket aktif
        $usedBy = \App\Models\ServicePackage::where('service_type', $serviceType->name)
            ->where('status', 'active')
            ->count();

        if ($usedBy > 0) {
            return response()->json([
                'success' => false,
                'message' => "Jenis layanan \"{$serviceType->name}\" masih digunakan oleh {$usedBy} paket aktif. Nonaktifkan paket terkait terlebih dahulu.",
            ], 422);
        }

        $serviceType->delete();

        return response()->json([
            'success' => true,
            'message' => 'Jenis layanan berhasil dihapus.',
        ]);
    }

    /**
     * Endpoint publik untuk dropdown (hanya active, tanpa paginasi).
     */
    public function active()
    {
        $types = ServiceType::where('status', 'active')
            ->orderBy('sort_order')
            ->orderBy('name')
            ->get(['id', 'name', 'description']);

        return response()->json([
            'success' => true,
            'data'    => $types,
        ]);
    }
}
