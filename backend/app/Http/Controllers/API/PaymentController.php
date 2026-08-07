<?php

namespace App\Http\Controllers\API;

use App\Http\Controllers\Controller;
use App\Models\Invoice;
use App\Models\Payment;
use App\Services\PaymentService;
use Illuminate\Http\Request;

class PaymentController extends Controller
{
    public function __construct(private PaymentService $paymentService) {}

    public function index(Request $request)
    {
        $query = Payment::with(['invoice.customer', 'invoice.booking', 'recordedBy']);

        if ($request->filled('invoice_id')) {
            $query->where('invoice_id', $request->invoice_id);
        }

        if ($request->filled('payment_method')) {
            $query->where('payment_method', $request->payment_method);
        }

        if ($request->filled('date_from')) {
            $query->where('payment_date', '>=', $request->date_from);
        }

        if ($request->filled('date_to')) {
            $query->where('payment_date', '<=', $request->date_to);
        }

        $payments = $query->orderByDesc('payment_date')->paginate($request->get('per_page', 15));

        return response()->json([
            'success' => true,
            'data'    => $payments,
        ]);
    }

    public function store(Request $request)
    {
        $validated = $request->validate([
            'invoice_id'       => 'required|exists:invoices,id',
            'amount'           => 'required|numeric|min:0.01',
            'payment_date'     => 'required|date',
            'payment_method'   => 'required|in:cash,transfer,e_wallet,other',
            'reference_number' => 'nullable|string|max:100',
            'notes'            => 'nullable|string',
        ]);

        $invoice = Invoice::findOrFail($validated['invoice_id']);

        if ($invoice->status === Invoice::STATUS_LUNAS) {
            return response()->json([
                'success' => false,
                'message' => 'Invoice sudah lunas.',
            ], 422);
        }

        try {
            $payment = $this->paymentService->recordPayment(
                $invoice,
                $validated,
                $request->user()->id
            );

            $payment->load(['invoice', 'recordedBy']);

            return response()->json([
                'success' => true,
                'message' => 'Pembayaran berhasil dicatat.',
                'data'    => $payment,
            ], 201);
        } catch (\InvalidArgumentException $e) {
            return response()->json([
                'success' => false,
                'message' => $e->getMessage(),
            ], 422);
        }
    }

    public function show(Payment $payment)
    {
        $payment->load(['invoice.booking.customer', 'recordedBy']);

        return response()->json([
            'success' => true,
            'data'    => $payment,
        ]);
    }
}
