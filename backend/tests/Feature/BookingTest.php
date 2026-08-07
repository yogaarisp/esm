<?php

namespace Tests\Feature;

use App\Models\Booking;
use App\Models\Customer;
use App\Models\Field;
use App\Models\Location;
use App\Models\ServicePackage;
use App\Models\User;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Illuminate\Support\Facades\Hash;
use Tests\TestCase;

class BookingTest extends TestCase
{
    use DatabaseTransactions;

    protected User $admin;
    protected string $adminToken;

    protected Customer $customer;
    protected Location $location;
    protected Field $field;
    protected ServicePackage $package;

    protected function setUp(): void
    {
        parent::setUp();

        $this->admin = User::factory()->create([
            'email'    => 'admin_bkg_' . uniqid() . '@enwaysport.com',
            'password' => Hash::make('password123'),
            'role'     => 'admin',
            'status'   => 'active',
        ]);

        $this->adminToken = $this->admin->createToken('admin-token', ['role:admin'])->plainTextToken;

        $this->customer = Customer::create([
            'customer_code' => 'CUS-BKG-' . rand(100, 999),
            'name'          => 'Customer Test Booking',
            'email'         => 'cust_bkg_' . uniqid() . '@example.com',
            'phone'         => '08123456789',
            'status'        => 'active',
        ]);

        $this->location = Location::create([
            'name'   => 'GOR Futsal Bintaro',
            'status' => 'active',
        ]);

        $this->field = Field::create([
            'location_id' => $this->location->id,
            'name'        => 'Lapangan 1 (Vinyl)',
            'status'      => 'active',
        ]);

        $this->package = ServicePackage::create([
            'name'         => 'Paket Gold Video',
            'service_type' => 'Video Documentation',
            'price'        => 1500000,
            'status'       => 'active',
        ]);
    }

    protected function authHeaders(): array
    {
        return [
            'Authorization' => 'Bearer ' . $this->adminToken,
            'Accept'        => 'application/json',
        ];
    }

    public function test_admin_can_create_booking_with_auto_number_and_price_calculation()
    {
        $payload = [
            'customer_id'    => $this->customer->id,
            'location_id'    => $this->location->id,
            'field_id'       => $this->field->id,
            'package_id'     => $this->package->id,
            'event_name'     => 'Turnamen Futsal Cup 2026',
            'booking_date'   => '2026-09-01',
            'start_time'     => '10:00',
            'end_time'       => '12:00',
            'subtotal'       => 1500000,
            'discount'       => 100000,
            'booking_status' => 'menunggu_konfirmasi',
            'notes'          => 'Bawa kamera 4K',
        ];

        $response = $this->withHeaders($this->authHeaders())
            ->postJson('/api/bookings', $payload);

        $response->assertStatus(201)
            ->assertJson([
                'success' => true,
                'message' => 'Booking berhasil dibuat.',
            ]);

        $bookingData = $response->json('data');
        $this->assertNotNull($bookingData['booking_number']);
        $this->assertStringStartsWith('BKG-', $bookingData['booking_number']);
        $this->assertEquals('1400000.00', $bookingData['total']); // 1500000 - 100000 = 1400000
    }

    public function test_backend_schedule_conflict_detection()
    {
        $date = '2026-09-10';

        // 1. Create Booking A: 10:00 - 12:00
        $bookingA = $this->withHeaders($this->authHeaders())
            ->postJson('/api/bookings', [
                'customer_id'    => $this->customer->id,
                'location_id'    => $this->location->id,
                'field_id'       => $this->field->id,
                'package_id'     => $this->package->id,
                'event_name'     => 'Booking A (10:00 - 12:00)',
                'booking_date'   => $date,
                'start_time'     => '10:00',
                'end_time'       => '12:00',
                'subtotal'       => 1000000,
                'booking_status' => 'dikonfirmasi',
            ]);
        $bookingA->assertStatus(201);

        // 2. Realtime check: 11:00 - 13:00 -> HAS CONFLICT
        $checkConflictResp = $this->withHeaders($this->authHeaders())
            ->getJson('/api/bookings/check-conflict?' . http_build_query([
                'field_id'     => $this->field->id,
                'booking_date' => $date,
                'start_time'   => '11:00',
                'end_time'     => '13:00',
            ]));
        $checkConflictResp->assertStatus(200)
            ->assertJsonPath('data.has_conflict', true);

        // 3. Attempt Booking B overlapping: 11:00 - 13:00 -> MUST BE REJECTED (422)
        $bookingB_Overlapping = $this->withHeaders($this->authHeaders())
            ->postJson('/api/bookings', [
                'customer_id'    => $this->customer->id,
                'location_id'    => $this->location->id,
                'field_id'       => $this->field->id,
                'package_id'     => $this->package->id,
                'event_name'     => 'Booking B Overlapping (11:00 - 13:00)',
                'booking_date'   => $date,
                'start_time'     => '11:00',
                'end_time'       => '13:00',
                'subtotal'       => 1000000,
                'booking_status' => 'menunggu_konfirmasi',
            ]);
        $bookingB_Overlapping->assertStatus(422)
            ->assertJson([
                'success' => false,
            ]);

        // 4. Realtime check: 12:00 - 14:00 -> NO CONFLICT
        $checkAdjacentResp = $this->withHeaders($this->authHeaders())
            ->getJson('/api/bookings/check-conflict?' . http_build_query([
                'field_id'     => $this->field->id,
                'booking_date' => $date,
                'start_time'   => '12:00',
                'end_time'     => '14:00',
            ]));
        $checkAdjacentResp->assertStatus(200)
            ->assertJsonPath('data.has_conflict', false);

        // 5. Attempt Booking B adjacent: 12:00 - 14:00 -> MUST BE ALLOWED (201)
        $bookingB_Adjacent = $this->withHeaders($this->authHeaders())
            ->postJson('/api/bookings', [
                'customer_id'    => $this->customer->id,
                'location_id'    => $this->location->id,
                'field_id'       => $this->field->id,
                'package_id'     => $this->package->id,
                'event_name'     => 'Booking B Adjacent (12:00 - 14:00)',
                'booking_date'   => $date,
                'start_time'     => '12:00',
                'end_time'       => '14:00',
                'subtotal'       => 1000000,
                'booking_status' => 'menunggu_konfirmasi',
            ]);
        $bookingB_Adjacent->assertStatus(201);
    }

    public function test_admin_can_update_booking_and_conflict_check_excludes_self()
    {
        $date = '2026-09-15';

        $createResp = $this->withHeaders($this->authHeaders())
            ->postJson('/api/bookings', [
                'customer_id'    => $this->customer->id,
                'location_id'    => $this->location->id,
                'field_id'       => $this->field->id,
                'package_id'     => $this->package->id,
                'event_name'     => 'Original Event',
                'booking_date'   => $date,
                'start_time'     => '14:00',
                'end_time'       => '16:00',
                'subtotal'       => 1200000,
                'booking_status' => 'menunggu_konfirmasi',
            ]);
        $bookingId = $createResp->json('data.id');

        // Update event name & time (self update should not conflict with self)
        $updateResp = $this->withHeaders($this->authHeaders())
            ->putJson('/api/bookings/' . $bookingId, [
                'event_name' => 'Updated Event Name',
                'start_time' => '14:00',
                'end_time'   => '16:00',
            ]);

        $updateResp->assertStatus(200)
            ->assertJsonPath('data.event_name', 'Updated Event Name');
    }
}
