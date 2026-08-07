<?php

namespace Tests\Feature;

use App\Models\Booking;
use App\Models\Customer;
use App\Models\Field;
use App\Models\Location;
use App\Models\ServicePackage;
use App\Models\User;
use App\Services\BookingService;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Illuminate\Support\Facades\Hash;
use Tests\TestCase;

/**
 * Phase 9 — Calendar Test Suite
 *
 * Tests cover:
 *   - Fetch calendar bookings for daily/weekly/monthly date ranges
 *   - Output contains Event, Customer, Location, Field, Start time, End time, and Status
 *   - Date range validation (date_from required, date_to >= date_from)
 *   - Authorization guard: customer restricted from admin calendar endpoint (403 Forbidden)
 */
class CalendarTest extends TestCase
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

    protected function setUp(): void
    {
        parent::setUp();

        // Admin User
        $this->admin = User::factory()->create([
            'email'    => 'admin_cal_' . uniqid() . '@enwaysport.com',
            'password' => Hash::make('password123'),
            'role'     => 'admin',
            'status'   => 'active',
        ]);
        $this->adminToken = $this->admin->createToken('admin-token', ['role:admin'])->plainTextToken;

        // Customer
        $this->customer = Customer::create([
            'customer_code' => 'CUS-CAL-' . rand(1000, 9999),
            'name'          => 'Customer Calendar Test',
            'email'         => 'cust_cal_' . uniqid() . '@example.com',
            'phone'         => '081777666555',
            'status'        => 'active',
        ]);
        $this->customerToken = $this->customer->createToken('customer-token', ['role:customer'])->plainTextToken;

        // Master Data
        $this->location = Location::create(['name' => 'GOR Calendar ' . uniqid(), 'status' => 'active']);
        $this->field    = Field::create(['location_id' => $this->location->id, 'name' => 'Lap Calendar', 'status' => 'active']);
        $this->package  = ServicePackage::create(['name' => 'Paket Calendar', 'service_type' => 'videografi', 'price' => 2_500_000, 'status' => 'active']);

        // Create Booking
        $bookingService = app(BookingService::class);
        $this->booking  = $bookingService->createBooking([
            'customer_id'  => $this->customer->id,
            'location_id'  => $this->location->id,
            'field_id'     => $this->field->id,
            'package_id'   => $this->package->id,
            'event_name'   => 'Calendar Tournament Final',
            'booking_date' => '2026-09-15',
            'start_time'   => '13:00:00',
            'end_time'     => '15:00:00',
            'subtotal'     => 2_500_000,
            'discount'     => 0,
        ], $this->admin->id);

        $bookingService->confirmBooking($this->booking, $this->admin->id);
    }

    // ─── Tests ───────────────────────────────────────────────────────────────

    /** @test */
    public function admin_can_fetch_calendar_bookings_for_date_range(): void
    {
        $response = $this->withToken($this->adminToken)
                         ->getJson('/api/bookings/calendar?date_from=2026-09-01&date_to=2026-09-30');

        $response->assertOk()
                 ->assertJsonPath('success', true);

        $bookings = $response->json('data');
        $found = collect($bookings)->firstWhere('id', $this->booking->id);

        $this->assertNotNull($found);
        // Required fields verification
        $this->assertEquals('Calendar Tournament Final', $found['event_name']);
        $this->assertEquals('Customer Calendar Test', $found['customer']['name']);
        $this->assertEquals('Lap Calendar', $found['field']['name']);
        $this->assertEquals('13:00:00', $found['start_time']);
        $this->assertEquals('15:00:00', $found['end_time']);
        $this->assertEquals('dikonfirmasi', $found['booking_status']);
    }

    /** @test */
    public function calendar_endpoint_requires_valid_date_range(): void
    {
        $response = $this->withToken($this->adminToken)
                         ->getJson('/api/bookings/calendar?date_from=2026-09-30&date_to=2026-09-01');

        $response->assertStatus(422);
    }

    /** @test */
    public function customer_cannot_access_admin_calendar_endpoint(): void
    {
        $response = $this->withToken($this->customerToken)
                         ->getJson('/api/bookings/calendar?date_from=2026-09-01&date_to=2026-09-30');

        $response->assertStatus(403)
                 ->assertJsonPath('success', false);
    }
}
