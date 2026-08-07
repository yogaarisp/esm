<?php

namespace Tests\Feature;

use App\Models\Booking;
use App\Models\Customer;
use App\Models\Field;
use App\Models\Location;
use App\Models\ProjectTracking;
use App\Models\ServicePackage;
use App\Models\User;
use App\Services\BookingService;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Illuminate\Support\Facades\Hash;
use Tests\TestCase;

/**
 * Phase 5 — Project Tracking Test Suite
 *
 * Tests cover:
 *   - Auto tracking record on booking confirmation
 *   - 7 ordered status steps timeline generation
 *   - Admin record tracking progress with status, timestamp, admin ID, notes
 *   - Customer view visual project timeline (authorized)
 *   - Customer restricted from viewing other customer's timeline
 */
class ProjectTrackingTest extends TestCase
{
    use DatabaseTransactions;

    protected User    $admin;
    protected string  $adminToken;
    protected Customer       $customer;
    protected string         $customerToken;
    protected Customer       $otherCustomer;
    protected string         $otherCustomerToken;
    protected Location       $location;
    protected Field          $field;
    protected ServicePackage $package;
    protected Booking        $booking;

    protected function setUp(): void
    {
        parent::setUp();

        // Admin User
        $this->admin = User::factory()->create([
            'email'    => 'admin_trk_' . uniqid() . '@enwaysport.com',
            'password' => Hash::make('password123'),
            'role'     => 'admin',
            'status'   => 'active',
        ]);
        $this->adminToken = $this->admin->createToken('admin-token', ['role:admin'])->plainTextToken;

        // Main Customer
        $this->customer = Customer::create([
            'customer_code' => 'CUS-TRK-' . rand(1000, 9999),
            'name'          => 'Customer Project Tracking',
            'email'         => 'cust_trk_' . uniqid() . '@example.com',
            'phone'         => '081999888777',
            'status'        => 'active',
        ]);
        $this->customerToken = $this->customer->createToken('customer-token', ['role:customer'])->plainTextToken;

        // Other Customer (for authorization tests)
        $this->otherCustomer = Customer::create([
            'customer_code' => 'CUS-TRK-' . rand(1000, 9999),
            'name'          => 'Other Customer',
            'email'         => 'other_trk_' . uniqid() . '@example.com',
            'phone'         => '081222333444',
            'status'        => 'active',
        ]);
        $this->otherCustomerToken = $this->otherCustomer->createToken('other-token', ['role:customer'])->plainTextToken;

        // Supporting Master Data
        $this->location = Location::create([
            'name'   => 'GOR Futsal Tracking ' . uniqid(),
            'status' => 'active',
        ]);

        $this->field = Field::create([
            'location_id' => $this->location->id,
            'name'        => 'Lapangan ' . uniqid(),
            'status'      => 'active',
        ]);

        $this->package = ServicePackage::create([
            'name'         => 'Paket Full Match Video',
            'service_type' => 'videografi',
            'price'        => 3_000_000,
            'status'       => 'active',
        ]);

        // Create & confirm booking → triggers first tracking status
        $bookingService = app(BookingService::class);
        $this->booking  = $bookingService->createBooking([
            'customer_id'  => $this->customer->id,
            'location_id'  => $this->location->id,
            'field_id'     => $this->field->id,
            'package_id'   => $this->package->id,
            'event_name'   => 'Final Match Basketball 2026',
            'booking_date' => '2026-11-15',
            'start_time'   => '10:00:00',
            'end_time'     => '12:00:00',
            'subtotal'     => 3_000_000,
            'discount'     => 0,
        ], $this->admin->id);

        $bookingService->confirmBooking($this->booking, $this->admin->id);
        $this->booking->refresh();
    }

    // ─── Tests ───────────────────────────────────────────────────────────────

    /** @test */
    public function first_tracking_is_created_on_booking_confirmation(): void
    {
        $firstTracking = ProjectTracking::where('booking_id', $this->booking->id)->first();

        $this->assertNotNull($firstTracking);
        $this->assertEquals(ProjectTracking::STATUS_BOOKING_DIKONFIRMASI, $firstTracking->status);
        $this->assertEquals($this->admin->id, $firstTracking->created_by);
    }

    /** @test */
    public function admin_can_view_project_tracking_timeline(): void
    {
        $response = $this->withToken($this->adminToken)
                         ->getJson("/api/projects/{$this->booking->id}/tracking");

        $response->assertOk()
                 ->assertJsonPath('success', true)
                 ->assertJsonStructure([
                     'success',
                     'data' => [
                         'booking',
                         'trackings',
                         'timeline',
                     ],
                 ]);

        // Check timeline steps count equals 7
        $timeline = $response->json('data.timeline');
        $this->assertCount(7, $timeline);
        $this->assertEquals('booking_dikonfirmasi', $timeline[0]['status']);
        $this->assertEquals('active', $timeline[0]['state']);
    }

    /** @test */
    public function admin_can_add_tracking_status_with_timestamp_admin_and_notes(): void
    {
        $trackedAt = '2026-11-15 10:15:00';
        $notes     = 'Tim videografer sudah menempatkan 3 kamera di lokasi.';

        $response = $this->withToken($this->adminToken)->postJson("/api/projects/{$this->booking->id}/tracking", [
            'status'     => ProjectTracking::STATUS_SHOOTING_BERLANGSUNG,
            'title'      => 'Shooting Berlangsung',
            'notes'      => $notes,
            'tracked_at' => $trackedAt,
        ]);

        $response->assertCreated()
                 ->assertJsonPath('success', true)
                 ->assertJsonPath('data.status', ProjectTracking::STATUS_SHOOTING_BERLANGSUNG)
                 ->assertJsonPath('data.notes', $notes);

        $this->assertDatabaseHas('project_trackings', [
            'booking_id' => $this->booking->id,
            'status'     => ProjectTracking::STATUS_SHOOTING_BERLANGSUNG,
            'created_by' => $this->admin->id,
            'notes'      => $notes,
        ]);
    }

    /** @test */
    public function timeline_correctly_updates_completed_and_active_states(): void
    {
        // Add 2 more steps: shooting_berlangsung and shooting_selesai
        $this->withToken($this->adminToken)->postJson("/api/projects/{$this->booking->id}/tracking", [
            'status' => ProjectTracking::STATUS_SHOOTING_BERLANGSUNG,
            'title'  => 'Shooting Berlangsung',
        ])->assertCreated();

        $this->withToken($this->adminToken)->postJson("/api/projects/{$this->booking->id}/tracking", [
            'status' => ProjectTracking::STATUS_SHOOTING_SELESAI,
            'title'  => 'Shooting Selesai',
        ])->assertCreated();

        $response = $this->withToken($this->adminToken)
                         ->getJson("/api/projects/{$this->booking->id}/tracking");

        $timeline = $response->json('data.timeline');

        // First two should be 'completed'
        $this->assertEquals('completed', $timeline[0]['state']); // booking_dikonfirmasi
        $this->assertEquals('completed', $timeline[1]['state']); // shooting_berlangsung
        // Third should be 'active'
        $this->assertEquals('active', $timeline[2]['state']);    // shooting_selesai
        // Rest should be 'pending'
        $this->assertEquals('pending', $timeline[3]['state']);   // proses_editing
    }

    /** @test */
    public function customer_can_view_own_project_tracking_timeline(): void
    {
        $response = $this->withToken($this->customerToken)
                         ->getJson("/api/customer/projects/{$this->booking->id}/tracking");

        $response->assertOk()
                 ->assertJsonPath('success', true)
                 ->assertJsonStructure([
                     'success',
                     'data' => [
                         'booking',
                         'trackings',
                         'timeline',
                     ],
                 ]);
    }

    /** @test */
    public function customer_cannot_view_other_customers_project_tracking(): void
    {
        $response = $this->withToken($this->otherCustomerToken)
                         ->getJson("/api/customer/projects/{$this->booking->id}/tracking");

        $response->assertStatus(404)
                 ->assertJsonPath('success', false);
    }
}
