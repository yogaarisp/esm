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
 * Phase 8 — Admin Dashboard Test Suite
 *
 * Tests cover:
 *   - Admin fetch operational metrics (booking_today, booking_month, revenue_month, outstanding, project_running, project_done)
 *   - Today's schedule with Jam, Customer, Event, Lokasi, Paket, Status, Payment status
 *   - Project Progress section displaying running projects with latest tracking status
 *   - Authorization guard: customer restricted from admin dashboard (403 Forbidden)
 */
class AdminDashboardTest extends TestCase
{
    use DatabaseTransactions;

    protected User    $admin;
    protected string  $adminToken;
    protected Customer       $customer;
    protected string         $customerToken;
    protected Location       $location;
    protected Field          $field;
    protected ServicePackage $package;
    protected Booking        $todayBooking;

    protected function setUp(): void
    {
        parent::setUp();

        // Admin User
        $this->admin = User::factory()->create([
            'email'    => 'admin_dsb_' . uniqid() . '@enwaysport.com',
            'password' => Hash::make('password123'),
            'role'     => 'admin',
            'status'   => 'active',
        ]);
        $this->adminToken = $this->admin->createToken('admin-token', ['role:admin'])->plainTextToken;

        // Customer
        $this->customer = Customer::create([
            'customer_code' => 'CUS-DSB-' . rand(1000, 9999),
            'name'          => 'Customer Dashboard Test',
            'email'         => 'cust_dsb_' . uniqid() . '@example.com',
            'phone'         => '081666777888',
            'status'        => 'active',
        ]);
        $this->customerToken = $this->customer->createToken('customer-token', ['role:customer'])->plainTextToken;

        // Master Data
        $this->location = Location::create(['name' => 'GOR Dashboard ' . uniqid(), 'status' => 'active']);
        $this->field    = Field::create(['location_id' => $this->location->id, 'name' => 'Lap Dashboard', 'status' => 'active']);
        $this->package  = ServicePackage::create(['name' => 'Paket Dashboard', 'service_type' => 'videografi', 'price' => 1_500_000, 'status' => 'active']);

        // Booking Today
        $bookingService = app(BookingService::class);
        $this->todayBooking = $bookingService->createBooking([
            'customer_id'  => $this->customer->id,
            'location_id'  => $this->location->id,
            'field_id'     => $this->field->id,
            'package_id'   => $this->package->id,
            'event_name'   => 'Today Championship Match',
            'booking_date' => now()->toDateString(),
            'start_time'   => '09:00:00',
            'end_time'     => '11:00:00',
            'subtotal'     => 1_500_000,
            'discount'     => 0,
        ], $this->admin->id);

        $bookingService->confirmBooking($this->todayBooking, $this->admin->id);
    }

    // ─── Tests ───────────────────────────────────────────────────────────────

    /** @test */
    public function admin_can_fetch_operational_dashboard_metrics(): void
    {
        $response = $this->withToken($this->adminToken)
                         ->getJson('/api/dashboard');

        $response->assertOk()
                 ->assertJsonPath('success', true)
                 ->assertJsonStructure([
                     'success',
                     'data' => [
                         'summary' => [
                             'booking_today',
                             'booking_month',
                             'revenue_month',
                             'outstanding',
                             'project_running',
                             'project_done',
                         ],
                         'today_schedule',
                         'upcoming_schedule',
                         'running_projects',
                     ],
                 ]);

        $summary = $response->json('data.summary');
        $this->assertGreaterThanOrEqual(1, $summary['booking_today']);
        $this->assertGreaterThanOrEqual(1, $summary['booking_month']);
        $this->assertGreaterThanOrEqual(1, $summary['project_running']);
    }

    /** @test */
    public function todays_schedule_contains_all_required_operational_fields(): void
    {
        $response = $this->withToken($this->adminToken)
                         ->getJson('/api/dashboard');

        $response->assertOk();
        $todaySchedule = $response->json('data.today_schedule');

        $found = collect($todaySchedule)->firstWhere('id', $this->todayBooking->id);
        $this->assertNotNull($found);

        // Required operational fields checks
        $this->assertEquals('09:00:00', $found['start_time']);
        $this->assertEquals('11:00:00', $found['end_time']);
        $this->assertEquals('Customer Dashboard Test', $found['customer']['name']);
        $this->assertEquals('Today Championship Match', $found['event_name']);
        $this->assertEquals('Lap Dashboard', $found['field']['name']);
        $this->assertEquals('GOR Dashboard ' . substr($this->location->name, 14), $found['location']['name']);
        $this->assertEquals('Paket Dashboard', $found['package']['name']);
        $this->assertEquals('dikonfirmasi', $found['booking_status']);
        $this->assertEquals('belum_bayar', $found['payment_status']);
    }

    /** @test */
    public function running_projects_displays_active_projects_with_latest_tracking(): void
    {
        $response = $this->withToken($this->adminToken)
                         ->getJson('/api/dashboard');

        $response->assertOk();
        $runningProjects = $response->json('data.running_projects');

        $found = collect($runningProjects)->firstWhere('id', $this->todayBooking->id);
        $this->assertNotNull($found);
        $this->assertNotNull($found['latest_tracking']);
        $this->assertEquals('Booking Dikonfirmasi', $found['latest_tracking']['title']);
    }

    /** @test */
    public function customer_cannot_access_admin_dashboard(): void
    {
        $response = $this->withToken($this->customerToken)
                         ->getJson('/api/dashboard');

        $response->assertStatus(403)
                 ->assertJsonPath('success', false)
                 ->assertJsonFragment(['message' => 'Akses ditolak. Diperlukan hak admin.']);
    }
}
