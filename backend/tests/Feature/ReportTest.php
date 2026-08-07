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
 * Phase 10 — Reports Test Suite
 *
 * Tests cover:
 *   - Booking Report: date range / customer / location / package / status filter
 *   - Payment Report: date range / payment status / payment method filter
 *   - Revenue Report: total_revenue, total_paid, outstanding, by_status breakdown
 *   - Project Report: total, in_progress, completed, cancelled counts
 *   - Authorization: customer cannot access any report endpoints (403)
 */
class ReportTest extends TestCase
{
    use DatabaseTransactions;

    protected User    $admin;
    protected string  $adminToken;
    protected Customer       $customer;
    protected string         $customerToken;
    protected Location       $location;
    protected Field          $field;
    protected ServicePackage $package;
    protected Booking        $booking;
    protected Invoice        $invoice;
    protected Payment        $payment;

    protected function setUp(): void
    {
        parent::setUp();

        // Admin
        $this->admin = User::factory()->create([
            'email'    => 'admin_rpt_' . uniqid() . '@enwaysport.com',
            'password' => Hash::make('password123'),
            'role'     => 'admin',
            'status'   => 'active',
        ]);
        $this->adminToken = $this->admin->createToken('admin-token', ['role:admin'])->plainTextToken;

        // Customer
        $this->customer = Customer::create([
            'customer_code' => 'CUS-RPT-' . rand(1000, 9999),
            'name'          => 'Customer Report Test',
            'email'         => 'cust_rpt_' . uniqid() . '@example.com',
            'phone'         => '081999888777',
            'status'        => 'active',
        ]);
        $this->customerToken = $this->customer->createToken('customer-token', ['role:customer'])->plainTextToken;

        // Master Data
        $this->location = Location::create(['name' => 'GOR Report ' . uniqid(), 'status' => 'active']);
        $this->field    = Field::create(['location_id' => $this->location->id, 'name' => 'Lap Report', 'status' => 'active']);
        $this->package  = ServicePackage::create(['name' => 'Paket Report', 'service_type' => 'videografi', 'price' => 3_000_000, 'status' => 'active']);

        // Booking + Confirm (auto creates Invoice + first tracking)
        $bookingService = app(BookingService::class);
        $this->booking  = $bookingService->createBooking([
            'customer_id'  => $this->customer->id,
            'location_id'  => $this->location->id,
            'field_id'     => $this->field->id,
            'package_id'   => $this->package->id,
            'event_name'   => 'Report Grand Final Event',
            'booking_date' => '2026-10-20',
            'start_time'   => '10:00:00',
            'end_time'     => '12:00:00',
            'subtotal'     => 3_000_000,
            'discount'     => 0,
        ], $this->admin->id);

        $bookingService->confirmBooking($this->booking, $this->admin->id);

        // Record a payment
        $this->invoice = $this->booking->fresh()->invoice;
        $this->payment = Payment::create([
            'invoice_id'       => $this->invoice->id,
            'amount'           => 1_500_000,
            'payment_date'     => '2026-10-21',
            'payment_method'   => 'transfer',
            'reference_number' => 'TRF-RPT-001',
            'recorded_by'      => $this->admin->id,
        ]);
        $this->invoice->update([
            'paid_amount'      => 1_500_000,
            'remaining_amount' => 1_500_000,
            'status'           => 'dp',
        ]);
        $this->booking->update(['payment_status' => 'dp']);
    }

    // ─── Revenue Report ───────────────────────────────────────────────────────

    /** @test */
    public function revenue_report_returns_total_paid_and_outstanding(): void
    {
        // No date filter — fetch all invoices to ensure our test invoice is included
        $response = $this->withToken($this->adminToken)
                         ->getJson('/api/reports/revenue');

        $response->assertOk()
                 ->assertJsonPath('success', true)
                 ->assertJsonStructure([
                     'success',
                     'data' => ['total_revenue', 'total_paid', 'total_outstanding', 'by_status'],
                 ]);

        $data = $response->json('data');
        $this->assertGreaterThanOrEqual(3_000_000, $data['total_revenue']);
        $this->assertGreaterThanOrEqual(1_500_000, $data['total_paid']);
        $this->assertGreaterThanOrEqual(1_500_000, $data['total_outstanding']);
    }

    /** @test */
    public function revenue_report_by_status_breakdown_contains_dp_status(): void
    {
        // No date filter — fetch all invoices so our DP invoice is included in breakdown
        $response = $this->withToken($this->adminToken)
                         ->getJson('/api/reports/revenue');

        $response->assertOk();
        $byStatus = $response->json('data.by_status');
        $dpEntry  = collect($byStatus)->firstWhere('status', 'dp');
        $this->assertNotNull($dpEntry);
        $this->assertGreaterThanOrEqual(1, $dpEntry['count']);
    }

    /** @test */
    public function revenue_report_date_filter_excludes_other_months(): void
    {
        $response = $this->withToken($this->adminToken)
                         ->getJson('/api/reports/revenue?date_from=2026-01-01&date_to=2026-01-31');

        $response->assertOk();
        // No invoices in January so totals should be 0
        $this->assertEquals(0, $response->json('data.total_revenue'));
    }

    // ─── Project Report ───────────────────────────────────────────────────────

    /** @test */
    public function project_report_returns_all_status_counts(): void
    {
        $response = $this->withToken($this->adminToken)
                         ->getJson('/api/reports/projects');

        $response->assertOk()
                 ->assertJsonStructure([
                     'success',
                     'data' => ['total', 'in_progress', 'completed', 'cancelled'],
                 ]);

        $data = $response->json('data');
        $this->assertGreaterThanOrEqual(1, $data['total']);
        $this->assertGreaterThanOrEqual(1, $data['in_progress']);
    }

    /** @test */
    public function project_report_date_range_filter_works(): void
    {
        $response = $this->withToken($this->adminToken)
                         ->getJson('/api/reports/projects?date_from=2026-10-01&date_to=2026-10-31');

        $response->assertOk();
        $data = $response->json('data');
        $this->assertGreaterThanOrEqual(1, $data['in_progress']);
    }

    // ─── Booking Report ───────────────────────────────────────────────────────

    /** @test */
    public function booking_report_returns_paginated_bookings(): void
    {
        $response = $this->withToken($this->adminToken)
                         ->getJson('/api/reports/bookings');

        $response->assertOk()
                 ->assertJsonStructure([
                     'success',
                     'data' => ['data', 'current_page', 'last_page', 'total'],
                 ]);

        $this->assertGreaterThanOrEqual(1, $response->json('data.total'));
    }

    /** @test */
    public function booking_report_filter_by_customer_id(): void
    {
        $response = $this->withToken($this->adminToken)
                         ->getJson("/api/reports/bookings?customer_id={$this->customer->id}");

        $response->assertOk();
        $bookings = $response->json('data.data');
        $found = collect($bookings)->firstWhere('id', $this->booking->id);
        $this->assertNotNull($found);
    }

    /** @test */
    public function booking_report_filter_by_location_id(): void
    {
        $response = $this->withToken($this->adminToken)
                         ->getJson("/api/reports/bookings?location_id={$this->location->id}");

        $response->assertOk();
        $bookings = $response->json('data.data');
        $found = collect($bookings)->firstWhere('id', $this->booking->id);
        $this->assertNotNull($found);
    }

    /** @test */
    public function booking_report_filter_by_package_id(): void
    {
        $response = $this->withToken($this->adminToken)
                         ->getJson("/api/reports/bookings?package_id={$this->package->id}");

        $response->assertOk();
        $bookings = $response->json('data.data');
        $found = collect($bookings)->firstWhere('id', $this->booking->id);
        $this->assertNotNull($found);
    }

    /** @test */
    public function booking_report_filter_by_booking_status(): void
    {
        $response = $this->withToken($this->adminToken)
                         ->getJson('/api/reports/bookings?booking_status=dikonfirmasi');

        $response->assertOk();
        $bookings = $response->json('data.data');
        $found = collect($bookings)->firstWhere('id', $this->booking->id);
        $this->assertNotNull($found);
    }

    /** @test */
    public function booking_report_filter_by_date_range(): void
    {
        $response = $this->withToken($this->adminToken)
                         ->getJson('/api/reports/bookings?date_from=2026-10-01&date_to=2026-10-31');

        $response->assertOk();
        $bookings = $response->json('data.data');
        $found = collect($bookings)->firstWhere('id', $this->booking->id);
        $this->assertNotNull($found);
    }

    // ─── Payment Report ───────────────────────────────────────────────────────

    /** @test */
    public function payment_report_returns_paginated_payments_with_total(): void
    {
        $response = $this->withToken($this->adminToken)
                         ->getJson('/api/reports/payments');

        $response->assertOk()
                 ->assertJsonStructure([
                     'success',
                     'data',
                     'meta' => ['total_payments'],
                 ]);

        $this->assertGreaterThanOrEqual(1_500_000, $response->json('meta.total_payments'));
    }

    /** @test */
    public function payment_report_filter_by_payment_method(): void
    {
        $response = $this->withToken($this->adminToken)
                         ->getJson('/api/reports/payments?payment_method=transfer');

        $response->assertOk();
        $payments = $response->json('data.data');
        $found = collect($payments)->firstWhere('id', $this->payment->id);
        $this->assertNotNull($found);
    }

    /** @test */
    public function payment_report_filter_by_date_range(): void
    {
        $response = $this->withToken($this->adminToken)
                         ->getJson('/api/reports/payments?date_from=2026-10-01&date_to=2026-10-31');

        $response->assertOk();
        $payments = $response->json('data.data');
        $found = collect($payments)->firstWhere('id', $this->payment->id);
        $this->assertNotNull($found);
    }

    /** @test */
    public function payment_report_filter_by_payment_status(): void
    {
        $response = $this->withToken($this->adminToken)
                         ->getJson('/api/reports/payments?payment_status=dp');

        $response->assertOk();
        $payments = $response->json('data.data');
        $found = collect($payments)->firstWhere('id', $this->payment->id);
        $this->assertNotNull($found);
    }

    // ─── Authorization Guards ─────────────────────────────────────────────────

    /** @test */
    public function customer_cannot_access_revenue_report(): void
    {
        $this->withToken($this->customerToken)->getJson('/api/reports/revenue')
             ->assertStatus(403)->assertJsonPath('success', false);
    }

    /** @test */
    public function customer_cannot_access_project_report(): void
    {
        $this->withToken($this->customerToken)->getJson('/api/reports/projects')
             ->assertStatus(403)->assertJsonPath('success', false);
    }

    /** @test */
    public function customer_cannot_access_booking_report(): void
    {
        $this->withToken($this->customerToken)->getJson('/api/reports/bookings')
             ->assertStatus(403)->assertJsonPath('success', false);
    }

    /** @test */
    public function customer_cannot_access_payment_report(): void
    {
        $this->withToken($this->customerToken)->getJson('/api/reports/payments')
             ->assertStatus(403)->assertJsonPath('success', false);
    }
}
