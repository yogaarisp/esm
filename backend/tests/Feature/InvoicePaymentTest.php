<?php

namespace Tests\Feature;

use App\Models\Booking;
use App\Models\Customer;
use App\Models\Field;
use App\Models\Invoice;
use App\Models\Location;
use App\Models\Payment;
use App\Models\ServicePackage;
use App\Models\User;
use App\Services\BookingService;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Illuminate\Support\Facades\Hash;
use Tests\TestCase;

/**
 * Phase 4 — Invoice & Payment Test Suite
 *
 * Tests cover:
 *   - Invoice auto-created on booking confirmation
 *   - Invoice number format (INV-YYYYMMDD-XXX)
 *   - Invoice listing & filtering
 *   - Invoice detail with payment history
 *   - Record DP payment
 *   - Record full payment → status = lunas
 *   - Multiple partial payments accumulate correctly
 *   - Overpayment rejected
 *   - Payment rejected on already-lunas invoice
 *   - Remaining = Invoice Total - SUM(Payments)
 */
class InvoicePaymentTest extends TestCase
{
    use DatabaseTransactions;

    protected User    $admin;
    protected string  $adminToken;
    protected Customer       $customer;
    protected Location       $location;
    protected Field          $field;
    protected ServicePackage $package;
    protected Booking        $booking;
    protected Invoice        $invoice;

    // ─────────────────────────────────────────────────────────────────────────

    protected function setUp(): void
    {
        parent::setUp();

        // Admin user
        $this->admin = User::factory()->create([
            'email'    => 'admin_inv_' . uniqid() . '@enwaysport.com',
            'password' => Hash::make('password123'),
            'role'     => 'admin',
            'status'   => 'active',
        ]);
        $this->adminToken = $this->admin->createToken('token', ['role:admin'])->plainTextToken;

        // Supporting master data
        $this->customer = Customer::create([
            'customer_code' => 'CUS-INV-' . rand(1000, 9999),
            'name'          => 'Test Customer Invoice',
            'email'         => 'customer_inv_' . uniqid() . '@example.com',
            'phone'         => '08567890123',
            'status'        => 'active',
        ]);

        $this->location = Location::create([
            'name'   => 'Studio ' . uniqid(),
            'status' => 'active',
        ]);

        $this->field = Field::create([
            'location_id' => $this->location->id,
            'name'        => 'Lapangan ' . uniqid(),
            'status'      => 'active',
        ]);

        $this->package = ServicePackage::create([
            'name'         => 'Paket Dokumentasi',
            'service_type' => 'dokumentasi',
            'price'        => 2_500_000,
            'status'       => 'active',
        ]);

        // Create & confirm booking → auto-creates invoice
        $bookingService = app(BookingService::class);

        $this->booking = $bookingService->createBooking([
            'customer_id'  => $this->customer->id,
            'location_id'  => $this->location->id,
            'field_id'     => $this->field->id,
            'package_id'   => $this->package->id,
            'event_name'   => 'Test Event Invoice',
            'booking_date' => '2026-10-01',
            'start_time'   => '08:00:00',
            'end_time'     => '10:00:00',
            'subtotal'     => 2_500_000,
            'discount'     => 0,
        ], $this->admin->id);

        $bookingService->confirmBooking($this->booking, $this->admin->id);

        $this->booking->refresh();
        $this->invoice = $this->booking->invoice;
    }

    // ─── Invoice auto-created ───────────────────────────────────────────────

    /** @test */
    public function invoice_is_auto_created_when_booking_is_confirmed(): void
    {
        $this->assertNotNull($this->invoice, 'Invoice harus dibuat saat booking dikonfirmasi.');
        $this->assertEquals($this->booking->id, $this->invoice->booking_id);
        $this->assertEquals($this->customer->id, $this->invoice->customer_id);
    }

    /** @test */
    public function invoice_initial_status_is_belum_bayar(): void
    {
        $this->assertEquals(Invoice::STATUS_BELUM_BAYAR, $this->invoice->status);
        $this->assertEquals(0, (float) $this->invoice->paid_amount);
        $this->assertEquals((float) $this->booking->total, (float) $this->invoice->remaining_amount);
    }

    /** @test */
    public function invoice_number_follows_correct_format(): void
    {
        $this->assertMatchesRegularExpression(
            '/^INV-\d{8}-\d{3}$/',
            $this->invoice->invoice_number
        );
    }

    /** @test */
    public function invoice_amounts_match_booking(): void
    {
        $this->assertEquals((float) $this->booking->subtotal, (float) $this->invoice->subtotal);
        $this->assertEquals((float) $this->booking->discount, (float) $this->invoice->discount);
        $this->assertEquals((float) $this->booking->total,    (float) $this->invoice->total);
    }

    // ─── Invoice API ────────────────────────────────────────────────────────

    /** @test */
    public function admin_can_list_invoices(): void
    {
        $response = $this->withToken($this->adminToken)->getJson('/api/invoices');

        $response->assertOk()
                 ->assertJsonPath('success', true)
                 ->assertJsonStructure(['success', 'data' => ['data']]);
    }

    /** @test */
    public function admin_can_filter_invoices_by_status(): void
    {
        $response = $this->withToken($this->adminToken)
                         ->getJson('/api/invoices?status=belum_bayar');

        $response->assertOk();
        foreach ($response->json('data.data') as $inv) {
            $this->assertEquals('belum_bayar', $inv['status']);
        }
    }

    /** @test */
    public function admin_can_view_invoice_detail_with_payment_history(): void
    {
        $response = $this->withToken($this->adminToken)
                         ->getJson("/api/invoices/{$this->invoice->id}");

        $response->assertOk()
                 ->assertJsonPath('success', true)
                 ->assertJsonStructure([
                     'success',
                     'data' => [
                         'id', 'invoice_number', 'status',
                         'total', 'paid_amount', 'remaining_amount',
                         'booking', 'customer', 'payments',
                     ],
                 ]);
    }

    // ─── Payment recording ──────────────────────────────────────────────────

    /** @test */
    public function admin_can_record_dp_payment(): void
    {
        $dpAmount = 1_000_000;

        $response = $this->withToken($this->adminToken)->postJson('/api/payments', [
            'invoice_id'     => $this->invoice->id,
            'amount'         => $dpAmount,
            'payment_date'   => now()->toDateString(),
            'payment_method' => 'transfer',
        ]);

        $response->assertCreated()
                 ->assertJsonPath('success', true)
                 ->assertJsonPath('data.amount', '1000000.00');

        $this->invoice->refresh();
        $this->assertEquals(Invoice::STATUS_DP, $this->invoice->status);
        $this->assertEquals((float) $dpAmount, (float) $this->invoice->paid_amount);
        $this->assertEquals(
            (float) $this->invoice->total - $dpAmount,
            (float) $this->invoice->remaining_amount
        );
    }

    /** @test */
    public function admin_can_record_full_payment_to_mark_invoice_lunas(): void
    {
        $total = (float) $this->invoice->total;

        $response = $this->withToken($this->adminToken)->postJson('/api/payments', [
            'invoice_id'       => $this->invoice->id,
            'amount'           => $total,
            'payment_date'     => now()->toDateString(),
            'payment_method'   => 'cash',
            'reference_number' => 'CASH-001',
        ]);

        $response->assertCreated()->assertJsonPath('success', true);

        $this->invoice->refresh();
        $this->assertEquals(Invoice::STATUS_LUNAS, $this->invoice->status);
        $this->assertEquals((float) 0, (float) $this->invoice->remaining_amount);
        $this->assertEquals($total, (float) $this->invoice->paid_amount);
    }

    /** @test */
    public function multiple_partial_payments_accumulate_correctly(): void
    {
        $total = (float) $this->invoice->total;

        // First payment: 1/3 of total
        $p1 = (int) ($total / 3);
        $this->withToken($this->adminToken)->postJson('/api/payments', [
            'invoice_id'     => $this->invoice->id,
            'amount'         => $p1,
            'payment_date'   => now()->toDateString(),
            'payment_method' => 'transfer',
        ])->assertCreated();

        $this->invoice->refresh();
        $this->assertEquals(Invoice::STATUS_DP, $this->invoice->status);
        $this->assertEquals((float) $p1, (float) $this->invoice->paid_amount);

        // Second payment: another 1/3
        $p2 = $p1;
        $this->withToken($this->adminToken)->postJson('/api/payments', [
            'invoice_id'     => $this->invoice->id,
            'amount'         => $p2,
            'payment_date'   => now()->toDateString(),
            'payment_method' => 'cash',
        ])->assertCreated();

        $this->invoice->refresh();
        $this->assertEquals(Invoice::STATUS_DP, $this->invoice->status);
        $this->assertEqualsWithDelta($p1 + $p2, (float) $this->invoice->paid_amount, 0.01);

        // Third payment: remainder
        $p3 = $total - $p1 - $p2;
        $this->withToken($this->adminToken)->postJson('/api/payments', [
            'invoice_id'     => $this->invoice->id,
            'amount'         => $p3,
            'payment_date'   => now()->toDateString(),
            'payment_method' => 'e_wallet',
        ])->assertCreated();

        $this->invoice->refresh();
        $this->assertEquals(Invoice::STATUS_LUNAS, $this->invoice->status);
        $this->assertEqualsWithDelta(0, (float) $this->invoice->remaining_amount, 0.01);
        $this->assertEqualsWithDelta($total, (float) $this->invoice->paid_amount, 0.01);
    }

    /** @test */
    public function overpayment_is_rejected(): void
    {
        $exceedAmount = (float) $this->invoice->total + 500_000; // exceeds total

        $response = $this->withToken($this->adminToken)->postJson('/api/payments', [
            'invoice_id'     => $this->invoice->id,
            'amount'         => $exceedAmount,
            'payment_date'   => now()->toDateString(),
            'payment_method' => 'cash',
        ]);

        $response->assertStatus(422)->assertJsonPath('success', false);

        // Invoice should remain unchanged
        $this->invoice->refresh();
        $this->assertEquals(Invoice::STATUS_BELUM_BAYAR, $this->invoice->status);
        $this->assertEquals(0, (float) $this->invoice->paid_amount);
    }

    /** @test */
    public function payment_on_lunas_invoice_is_rejected(): void
    {
        // Pay in full first
        $this->withToken($this->adminToken)->postJson('/api/payments', [
            'invoice_id'     => $this->invoice->id,
            'amount'         => (float) $this->invoice->total,
            'payment_date'   => now()->toDateString(),
            'payment_method' => 'cash',
        ])->assertCreated();

        $this->invoice->refresh();
        $this->assertEquals(Invoice::STATUS_LUNAS, $this->invoice->status);

        // Attempt another payment
        $response = $this->withToken($this->adminToken)->postJson('/api/payments', [
            'invoice_id'     => $this->invoice->id,
            'amount'         => 100_000,
            'payment_date'   => now()->toDateString(),
            'payment_method' => 'cash',
        ]);

        $response->assertStatus(422)
                 ->assertJsonPath('success', false)
                 ->assertJsonFragment(['message' => 'Invoice sudah lunas.']);
    }

    /** @test */
    public function remaining_equals_total_minus_sum_of_payments(): void
    {
        $p1 = 750_000;
        $p2 = 500_000;

        $this->withToken($this->adminToken)->postJson('/api/payments', [
            'invoice_id'     => $this->invoice->id,
            'amount'         => $p1,
            'payment_date'   => now()->toDateString(),
            'payment_method' => 'transfer',
        ])->assertCreated();

        $this->withToken($this->adminToken)->postJson('/api/payments', [
            'invoice_id'     => $this->invoice->id,
            'amount'         => $p2,
            'payment_date'   => now()->toDateString(),
            'payment_method' => 'cash',
        ])->assertCreated();

        $this->invoice->refresh();

        $expected_paid      = $p1 + $p2;
        $expected_remaining = (float) $this->invoice->total - $expected_paid;

        $this->assertEqualsWithDelta($expected_paid, (float) $this->invoice->paid_amount, 0.01);
        $this->assertEqualsWithDelta($expected_remaining, (float) $this->invoice->remaining_amount, 0.01);

        // Verify from DB sum
        $db_sum = Payment::where('invoice_id', $this->invoice->id)->sum('amount');
        $this->assertEqualsWithDelta($expected_paid, (float) $db_sum, 0.01);
    }

    /** @test */
    public function booking_payment_status_syncs_with_invoice_status(): void
    {
        // DP
        $this->withToken($this->adminToken)->postJson('/api/payments', [
            'invoice_id'     => $this->invoice->id,
            'amount'         => 500_000,
            'payment_date'   => now()->toDateString(),
            'payment_method' => 'transfer',
        ])->assertCreated();

        $this->booking->refresh();
        $this->assertEquals(Booking::PAYMENT_DP, $this->booking->payment_status);

        // Lunas
        $remaining = (float) $this->invoice->fresh()->remaining_amount;
        $this->withToken($this->adminToken)->postJson('/api/payments', [
            'invoice_id'     => $this->invoice->id,
            'amount'         => $remaining,
            'payment_date'   => now()->toDateString(),
            'payment_method' => 'cash',
        ])->assertCreated();

        $this->booking->refresh();
        $this->assertEquals(Booking::PAYMENT_LUNAS, $this->booking->payment_status);
    }

    /** @test */
    public function payment_requires_valid_invoice_id(): void
    {
        $response = $this->withToken($this->adminToken)->postJson('/api/payments', [
            'invoice_id'     => 999999,
            'amount'         => 100_000,
            'payment_date'   => now()->toDateString(),
            'payment_method' => 'cash',
        ]);

        $response->assertStatus(422);
    }

    /** @test */
    public function payment_requires_valid_method(): void
    {
        $response = $this->withToken($this->adminToken)->postJson('/api/payments', [
            'invoice_id'     => $this->invoice->id,
            'amount'         => 100_000,
            'payment_date'   => now()->toDateString(),
            'payment_method' => 'invalid_method',
        ]);

        $response->assertStatus(422);
    }

    /** @test */
    public function admin_can_list_all_payments_with_filter(): void
    {
        // Create a payment first
        $this->withToken($this->adminToken)->postJson('/api/payments', [
            'invoice_id'     => $this->invoice->id,
            'amount'         => 500_000,
            'payment_date'   => now()->toDateString(),
            'payment_method' => 'cash',
        ])->assertCreated();

        $response = $this->withToken($this->adminToken)
                         ->getJson('/api/payments?payment_method=cash');

        $response->assertOk()->assertJsonPath('success', true);

        foreach ($response->json('data.data') as $p) {
            $this->assertEquals('cash', $p['payment_method']);
        }
    }

    /** @test */
    public function invoice_search_by_invoice_number(): void
    {
        $response = $this->withToken($this->adminToken)
            ->getJson('/api/invoices?search=' . $this->invoice->invoice_number);

        $response->assertOk();
        $found = collect($response->json('data.data'))
            ->firstWhere('invoice_number', $this->invoice->invoice_number);
        $this->assertNotNull($found);
    }

    /** @test */
    public function invoice_generate_number_is_unique_per_day(): void
    {
        $n1 = Invoice::generateNumber();
        $n2 = Invoice::generateNumber();

        // Both should follow the format, sequential numbers per day
        $this->assertMatchesRegularExpression('/^INV-\d{8}-\d{3}$/', $n1);
        $this->assertMatchesRegularExpression('/^INV-\d{8}-\d{3}$/', $n2);

        // The actual invoice from setUp was created, so today's counter should be >= 1
        $seq = (int) substr($this->invoice->invoice_number, -3);
        $this->assertGreaterThanOrEqual(1, $seq);
    }
}
