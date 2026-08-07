<?php

namespace App\Http\Controllers\API;

use App\Http\Controllers\Controller;
use App\Models\Customer;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\Rule;

class CustomerController extends Controller
{
    public function index(Request $request)
    {
        $query = Customer::query();

        if ($request->filled('search')) {
            $search = $request->search;
            $query->where(function ($q) use ($search) {
                $q->where('name', 'like', "%{$search}%")
                  ->orWhere('email', 'like', "%{$search}%")
                  ->orWhere('phone', 'like', "%{$search}%")
                  ->orWhere('customer_code', 'like', "%{$search}%");
            });
        }

        if ($request->filled('status')) {
            $query->where('status', $request->status);
        }

        $customers = $query->orderBy('name')->paginate($request->get('per_page', 15));

        return response()->json([
            'success' => true,
            'data'    => $customers,
        ]);
    }

    public function store(Request $request)
    {
        $validated = $request->validate([
            'name'      => 'required|string|max:255',
            'email'     => 'nullable|email|unique:customers,email',
            'phone'     => 'nullable|string|max:20',
            'whatsapp'  => 'nullable|string|max:20',
            'address'   => 'nullable|string',
            'notes'     => 'nullable|string',
            'password'  => 'nullable|string|min:6',
            'status'    => 'nullable|in:active,inactive',
        ]);

        $validated['customer_code'] = Customer::generateCode();
        if (!empty($validated['password'])) {
            $validated['password'] = Hash::make($validated['password']);
        } else {
            unset($validated['password']);
        }

        $customer = Customer::create($validated);

        return response()->json([
            'success' => true,
            'message' => 'Customer berhasil ditambahkan.',
            'data'    => $customer,
        ], 201);
    }

    public function show(Customer $customer)
    {
        $customer->load(['bookings' => function ($q) {
            $q->with(['location', 'field', 'package', 'invoice'])
              ->orderByDesc('booking_date');
        }]);

        return response()->json([
            'success' => true,
            'data'    => $customer,
        ]);
    }

    public function update(Request $request, Customer $customer)
    {
        $validated = $request->validate([
            'name'     => 'sometimes|required|string|max:255',
            'email'    => ['sometimes', 'nullable', 'email', Rule::unique('customers', 'email')->ignore($customer->id)],
            'phone'    => 'nullable|string|max:20',
            'whatsapp' => 'nullable|string|max:20',
            'address'  => 'nullable|string',
            'notes'    => 'nullable|string',
            'password' => 'nullable|string|min:6',
            'status'   => 'nullable|in:active,inactive',
        ]);

        if (!empty($validated['password'])) {
            $validated['password'] = Hash::make($validated['password']);
        } else {
            unset($validated['password']);
        }

        $customer->update($validated);

        return response()->json([
            'success' => true,
            'message' => 'Customer berhasil diperbarui.',
            'data'    => $customer->fresh(),
        ]);
    }

    public function destroy(Customer $customer)
    {
        // Soft delete only
        $customer->delete();

        return response()->json([
            'success' => true,
            'message' => 'Customer berhasil dihapus.',
        ]);
    }

    public function bookingHistory(Customer $customer)
    {
        $bookings = $customer->bookings()
            ->with(['location', 'field', 'package', 'invoice'])
            ->orderByDesc('booking_date')
            ->paginate(10);

        return response()->json([
            'success' => true,
            'data'    => $bookings,
        ]);
    }
}
