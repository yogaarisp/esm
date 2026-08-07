<?php

namespace App\Http\Controllers\API;

use App\Http\Controllers\Controller;
use App\Models\ServicePackage;
use Illuminate\Http\Request;

class ServicePackageController extends Controller
{
    public function index(Request $request)
    {
        $query = ServicePackage::query();

        if ($request->filled('status')) {
            $query->where('status', $request->status);
        }

        if ($request->filled('service_type')) {
            $query->where('service_type', $request->service_type);
        }

        if ($request->filled('search')) {
            $query->where('name', 'like', '%' . $request->search . '%');
        }

        $packages = $query->orderBy('name')->paginate($request->get('per_page', 50));

        return response()->json([
            'success' => true,
            'data'    => $packages,
        ]);
    }

    public function store(Request $request)
    {
        $validated = $request->validate([
            'name'         => 'required|string|max:255',
            'service_type' => 'required|string|max:100',
            'description'  => 'nullable|string',
            'duration'     => 'nullable|integer|min:1',
            'price'        => 'required|numeric|min:0',
            'status'       => 'nullable|in:active,inactive',
        ]);

        $package = ServicePackage::create($validated);

        return response()->json([
            'success' => true,
            'message' => 'Paket berhasil ditambahkan.',
            'data'    => $package,
        ], 201);
    }

    public function show(ServicePackage $package)
    {
        return response()->json([
            'success' => true,
            'data'    => $package,
        ]);
    }

    public function update(Request $request, ServicePackage $package)
    {
        $validated = $request->validate([
            'name'         => 'sometimes|required|string|max:255',
            'service_type' => 'sometimes|required|string|max:100',
            'description'  => 'nullable|string',
            'duration'     => 'nullable|integer|min:1',
            'price'        => 'sometimes|required|numeric|min:0',
            'status'       => 'nullable|in:active,inactive',
        ]);

        $package->update($validated);

        return response()->json([
            'success' => true,
            'message' => 'Paket berhasil diperbarui.',
            'data'    => $package->fresh(),
        ]);
    }

    public function destroy(ServicePackage $package)
    {
        $package->delete();

        return response()->json([
            'success' => true,
            'message' => 'Paket berhasil dihapus.',
        ]);
    }
}
