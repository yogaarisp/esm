<?php

namespace Tests\Feature;

use App\Models\Booking;
use App\Models\Customer;
use App\Models\Field;
use App\Models\Invoice;
use App\Models\Location;
use App\Models\ProjectTracking;
use App\Models\ServicePackage;
use App\Models\User;
use App\Models\VideoResult;
use App\Services\BookingService;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Illuminate\Support\Facades\Hash;
use Tests\TestCase;

/**
 * Phase 7 — Customer Portal & Authorization Security Test Suite
 *
 * Tests cover:
 *   - Customer portal view access (Dashboard, Bookings, Booking Detail, Invoices, Invoice Detail, Project Tracking, Video Results)
 *   - Customer CANNOT view other customers' data
 *   - Customer CANNOT modify payments or project tracking
 *   - Customer CANNOT access admin endpoints (middleware 403 response)
 */
class CustomerPortalTest extends TestCase
{
    use DatabaseTransactions;

    protected User    $admin;
    protected Customer       $customer;
    protected string         $customerToken;
    protected Customer       $otherCustomer;
    protected string         $otherCustomerToken;
    protected Location       $location;
    protected Field          $field;
    protected ServicePackage $package;
    protected Booking        $booking;
    protected Invoice        $invoice;

    protected function setUp(): void
    {
        parent::setUp();

        // Admin User
        $this->admin = User::factory()->create([
            'email'    => 'admin_cst_' . uniqid() . '@enwaysport.com',
            'password' => Hash::make('password123'),
            'role'     => 'admin',
            'status'   => 'active',
        ]);

        // Primary Customer
        $this->customer = Customer::create([
            'customer_code' => 'CUS-POR-' . rand(1000, 9999),
            'name'          => 'Customer Primary Portal',
            'email'         => 'cust_por_' . uniqid() . '@example.com',
            'phone'         => '081555666777',
            'status'        => 'active',
        ]);
        $this->customerToken = $this->customer->createToken('customer-token', ['role:customer'])->plainTextToken;

        // Other Customer
        $this->otherCustomer = Customer::create([
            'customer_code' => 'CUS-POR-' . rand(1000, 9999),
            'name'          => 'Customer Foreign Portal',
            'email'         => 'foreign_por_' . uniqid() . '@example.com',
            'phone'         => '081888999000',
            'status'        => 'active',
        ]);
        $this->otherCustomerToken = $this->otherCustomer->createToken('other-token', ['role:customer'])->plainTextToken;

        // Master Data & Booking
        $this->location = Location::create(['name' => 'Studio Portal ' . uniqid(), 'status' => 'active']);
        $this->field    = Field::create(['location_id' => $this->location->id, 'name' => 'Lap Portal', 'status' => 'active']);
        $this->package  = ServicePackage::create(['name' => 'Paket Portal', 'service_type' => 'videografi', 'price' => 2_000_000, 'status' => 'active']);

        $bookingService = app(BookingService::class);
        $this->booking  = $bookingService->createBooking([
            'customer_id'  => $this->customer->id,
            'location_id'  => $this->location->id,
            'field_id'     => $this->field->id,
            'package_id'   => $this->package->id,
            'event_name'   => 'League Cup Portal 2026',
            'booking_date' => '2026-12-10',
            'start_time'   => '16:00:00',
            'end_time'     => '18:00:00',
            'subtotal'     => 2_000_000,
            'discount'     => 0,
        ], $this->admin->id);

        $bookingService->confirmBooking($this->booking, $this->admin->id);
        $this->booking->refresh();
        $this->invoice = $this->booking->invoice;

        VideoResult::create([
            'booking_id' => $this->booking->id,
            'title'      => 'Final Video Match',
            'platform'   => 'google_drive',
            'url'        => 'https://drive.google.com/final',
            'status'     => 'ready',
        ]);
    }

    // ─── Authorized Customer Access Tests ────────────────────────────────────

    /** @test */
    public function customer_can_access_own_dashboard(): void
    {
        $response = $this->withToken($this->customerToken)
                         ->getJson('/api/customer/dashboard');

        $response->assertOk()
                 ->assertJsonPath('success', true)
                 ->assertJsonStructure(['success', 'data' => ['active_bookings', 'pending_payments', 'recent_results']]);
    }

    /** @test */
    public function customer_can_access_own_bookings_list(): void
    {
        $response = $this->withToken($this->customerToken)
                         ->getJson('/api/customer/bookings');

        $response->assertOk()
                 ->assertJsonPath('success', true);
        $this->assertCount(1, $response->json('data.data'));
    }

    /** @test */
    public function customer_can_access_own_booking_detail(): void
    {
        $response = $this->withToken($this->customerToken)
                         ->getJson("/api/customer/bookings/{$this->booking->id}");

        $response->assertOk()
                 ->assertJsonPath('success', true)
                 ->assertJsonPath('data.id', $this->booking->id);
    }

    /** @test */
    public function customer_can_access_own_invoices_list_and_detail(): void
    {
        $listResponse = $this->withToken($this->customerToken)
                             ->getJson('/api/customer/invoices');
        $listResponse->assertOk();

        $detailResponse = $this->withToken($this->customerToken)
                               ->getJson("/api/customer/invoices/{$this->invoice->id}");
        $detailResponse->assertOk()->assertJsonPath('data.id', $this->invoice->id);
    }

    /** @test */
    public function customer_can_access_own_project_tracking(): void
    {
        $response = $this->withToken($this->customerToken)
                         ->getJson("/api/customer/projects/{$this->booking->id}/tracking");

        $response->assertOk()
                 ->assertJsonPath('success', true);
    }

    /** @test */
    public function customer_can_access_own_video_results(): void
    {
        $response = $this->withToken($this->customerToken)
                         ->getJson('/api/customer/results');

        $response->assertOk()
                 ->assertJsonPath('success', true);
        $titles = collect($response->json('data.data'))->pluck('title')->toArray();
        $this->assertContains('Final Video Match', $titles);
    }

    // ─── Security & Authorization Restriction Tests ─────────────────────────

    /** @test */
    public function customer_cannot_view_other_customers_booking_detail(): void
    {
        $response = $this->withToken($this->otherCustomerToken)
                         ->getJson("/api/customer/bookings/{$this->booking->id}");

        $response->assertStatus(404)
                 ->assertJsonPath('success', false);
    }

    /** @test */
    public function customer_cannot_view_other_customers_invoice_detail(): void
    {
        $response = $this->withToken($this->otherCustomerToken)
                         ->getJson("/api/customer/invoices/{$this->invoice->id}");

        $response->assertStatus(404)
                 ->assertJsonPath('success', false);
    }

    /** @test */
    public function customer_cannot_access_admin_customer_management(): void
    {
        $response = $this->withToken($this->customerToken)
                         ->getJson('/api/customers');

        $response->assertStatus(403)
                 ->assertJsonPath('success', false)
                 ->assertJsonFragment(['message' => 'Akses ditolak. Diperlukan hak admin.']);
    }

    /** @test */
    public function customer_cannot_record_payment(): void
    {
        $response = $this->withToken($this->customerToken)
                         ->postJson('/api/payments', [
                             'invoice_id'     => $this->invoice->id,
                             'amount'         => 500_000,
                             'payment_date'   => now()->toDateString(),
                             'payment_method' => 'cash',
                         ]);

        $response->assertStatus(403)
                 ->assertJsonPath('success', false);
    }

    /** @test */
    public function customer_cannot_update_project_tracking(): void
    {
        $response = $this->withToken($this->customerToken)
                         ->postJson("/api/projects/{$this->booking->id}/tracking", [
                             'status' => 'selesai',
                             'title'  => 'Illegal Update',
                         ]);

        $response->assertStatus(403)
                 ->assertJsonPath('success', false);
    }
}
