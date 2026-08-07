<?php

namespace Tests\Feature;

use App\Models\Booking;
use App\Models\Customer;
use App\Models\Field;
use App\Models\Invoice;
use App\Models\Location;
use App\Models\Payment;
use App\Models\ProjectTracking;
use App\Models\ServicePackage;
use App\Models\User;
use App\Models\VideoResult;
use App\Services\BookingService;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Illuminate\Support\Facades\Hash;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

/**
 * PHASE 12 — END-TO-END COMPREHENSIVE TESTING MATRIX
 *
 * Verifies complete system workflow across all 11 phases:
 *  1. Booking: Create, Edit, Cancel, Conflict detection, Non-conflict adjacent booking
 *  2. Payment: Belum Bayar -> DP -> Second Payment -> Lunas & Payment History calculation
 *  3. Tracking: Status update, Timestamp, Admin tracking view, Customer tracking view
 *  4. Video Delivery: Add result, Edit result, Customer access
 *  5. Customer Authorization Isolation: Customer A CANNOT access Customer B's
 *     Booking, Invoice, Payment, Video, or Project tracking.
 */
class EndToEndMatrixTest extends TestCase
{
    use DatabaseTransactions;

    protected User $admin;
    protected Customer $customerA;
    protected Customer $customerB;
    protected Location $location;
    protected Field $field;
    protected ServicePackage $package;

    protected function setUp(): void
    {
        parent::setUp();

        // 1. Admin Setup
        $this->admin = User::factory()->create([
            'email'    => 'admin_e2e_' . uniqid() . '@enwaysport.com',
            'password' => Hash::make('password123'),
            'role'     => 'admin',
            'status'   => 'active',
        ]);

        // 2. Customer A Setup
        $this->customerA = Customer::create([
            'customer_code' => 'CUS-E2E-A-' . rand(1000, 9999),
            'name'          => 'Customer Alpha E2E',
            'email'         => 'cust_a_' . uniqid() . '@example.com',
            'phone'         => '08111111111',
            'status'        => 'active',
        ]);

        // 3. Customer B Setup
        $this->customerB = Customer::create([
            'customer_code' => 'CUS-E2E-B-' . rand(1000, 9999),
            'name'          => 'Customer Beta E2E',
            'email'         => 'cust_b_' . uniqid() . '@example.com',
            'phone'         => '08222222222',
            'status'        => 'active',
        ]);

        // 4. Master Data Setup
        $this->location = Location::create(['name' => 'GOR E2E Stadium ' . uniqid(), 'status' => 'active']);
        $this->field    = Field::create(['location_id' => $this->location->id, 'name' => 'Court 1 E2E', 'status' => 'active']);
        $this->package  = ServicePackage::create([
            'name'         => 'Package E2E Ultimate',
            'service_type' => 'videografi',
            'price'        => 2_000_000,
            'status'       => 'active',
        ]);
    }

    // ─── 1. BOOKING MATRIX ───────────────────────────────────────────────────

    /** @test */
    public function e2e_booking_create_edit_cancel_conflict_and_non_conflict(): void
    {
        Sanctum::actingAs($this->admin, ['role:admin']);
        $date = '2026-11-10';

        // A. Create Booking A (10:00 - 12:00)
        $createResp = $this->postJson('/api/bookings', [
            'customer_id'    => $this->customerA->id,
            'location_id'    => $this->location->id,
            'field_id'       => $this->field->id,
            'package_id'     => $this->package->id,
            'event_name'     => 'E2E Cup Final Match',
            'booking_date'   => $date,
            'start_time'     => '10:00',
            'end_time'       => '12:00',
            'subtotal'       => 2_000_000,
            'discount'       => 200_000,
            'booking_status' => 'dikonfirmasi',
        ]);

        $createResp->assertCreated()
                   ->assertJsonPath('success', true);

        $bookingA = $createResp->json('data');
        $this->assertStringStartsWith('BKG-', $bookingA['booking_number']);
        $this->assertEquals('1800000.00', $bookingA['total']);

        // B. Conflict Detection: Overlapping booking 11:00 - 13:00 MUST BE REJECTED
        $conflictAttempt = $this->postJson('/api/bookings', [
            'customer_id'    => $this->customerB->id,
            'location_id'    => $this->location->id,
            'field_id'       => $this->field->id,
            'package_id'     => $this->package->id,
            'event_name'     => 'Conflicting Overlap Match',
            'booking_date'   => $date,
            'start_time'     => '11:00',
            'end_time'       => '13:00',
            'subtotal'       => 2_000_000,
            'booking_status' => 'menunggu_konfirmasi',
        ]);

        $conflictAttempt->assertStatus(422)
                         ->assertJsonPath('success', false);

        // C. Non-conflict: Adjacent booking 12:00 - 14:00 MUST BE ALLOWED
        $nonConflictAttempt = $this->postJson('/api/bookings', [
            'customer_id'    => $this->customerB->id,
            'location_id'    => $this->location->id,
            'field_id'       => $this->field->id,
            'package_id'     => $this->package->id,
            'event_name'     => 'Adjacent Non-Conflict Match',
            'booking_date'   => $date,
            'start_time'     => '12:00',
            'end_time'       => '14:00',
            'subtotal'       => 2_000_000,
            'booking_status' => 'dikonfirmasi',
        ]);

        $nonConflictAttempt->assertCreated()
                           ->assertJsonPath('success', true);

        // D. Edit Booking A details
        $editResp = $this->putJson('/api/bookings/' . $bookingA['id'], [
            'event_name' => 'E2E Cup Final Match (Grand Championship)',
            'notes'      => 'Multicam Setup 4K',
        ]);

        $editResp->assertOk()
                 ->assertJsonPath('data.event_name', 'E2E Cup Final Match (Grand Championship)');

        // E. Cancel Booking
        $cancelResp = $this->deleteJson('/api/bookings/' . $nonConflictAttempt->json('data.id'));
        $cancelResp->assertOk();
        $this->assertDatabaseHas('bookings', [
            'id'             => $nonConflictAttempt->json('data.id'),
            'booking_status' => 'dibatalkan',
        ]);
    }

    // ─── 2. PAYMENT MATRIX ───────────────────────────────────────────────────

    /** @test */
    public function e2e_payment_flow_belum_bayar_dp_second_payment_lunas_and_history(): void
    {
        Sanctum::actingAs($this->admin, ['role:admin']);
        $bookingService = app(BookingService::class);
        $booking = $bookingService->createBooking([
            'customer_id'  => $this->customerA->id,
            'location_id'  => $this->location->id,
            'field_id'     => $this->field->id,
            'package_id'   => $this->package->id,
            'event_name'   => 'Payment Flow Master Test',
            'booking_date' => '2026-11-15',
            'start_time'   => '15:00',
            'end_time'     => '17:00',
            'subtotal'     => 2_000_000,
            'discount'     => 0,
        ], $this->admin->id);

        // A. Confirm booking -> Invoice auto created (Status: belum_bayar)
        $bookingService->confirmBooking($booking, $this->admin->id);
        $invoice = $booking->fresh()->invoice;

        $this->assertNotNull($invoice);
        $this->assertEquals('belum_bayar', $invoice->status);
        $this->assertEquals('2000000.00', $invoice->total);
        $this->assertEquals('2000000.00', $invoice->remaining_amount);
        $this->assertEquals('0.00', $invoice->paid_amount);

        // B. First Payment (DP 50% = 1,000,000)
        $dpPaymentResp = $this->postJson('/api/payments', [
            'invoice_id'       => $invoice->id,
            'amount'           => 1_000_000,
            'payment_date'     => now()->toDateString(),
            'payment_method'   => 'transfer',
            'reference_number' => 'TRF-DP-1001',
            'notes'            => 'DP 50%',
        ]);

        $dpPaymentResp->assertCreated();
        $invoice = $invoice->fresh();
        $this->assertEquals('dp', $invoice->status);
        $this->assertEquals('1000000.00', $invoice->paid_amount);
        $this->assertEquals('1000000.00', $invoice->remaining_amount); // Remaining = Total - SUM(Payments)
        $this->assertEquals('dp', $booking->fresh()->payment_status);

        // C. Second Payment (Remaining 1,000,000) -> Status becomes Lunas
        $lunasPaymentResp = $this->postJson('/api/payments', [
            'invoice_id'       => $invoice->id,
            'amount'           => 1_000_000,
            'payment_date'     => now()->toDateString(),
            'payment_method'   => 'e_wallet',
            'reference_number' => 'EWAL-LUNAS-1002',
            'notes'            => 'Pelunasan 100%',
        ]);

        $lunasPaymentResp->assertCreated();
        $invoice = $invoice->fresh();
        $this->assertEquals('lunas', $invoice->status);
        $this->assertEquals('2000000.00', $invoice->paid_amount);
        $this->assertEquals('0.00', $invoice->remaining_amount);
        $this->assertEquals('lunas', $booking->fresh()->payment_status);

        // D. Payment History verification
        $historyResp = $this->getJson('/api/invoices/' . $invoice->id);
        $historyResp->assertOk();
        $payments = $historyResp->json('data.payments');
        $this->assertCount(2, $payments);
        $this->assertEquals('1000000.00', $payments[0]['amount']);
        $this->assertEquals('1000000.00', $payments[1]['amount']);
        $this->assertEquals($this->admin->id, $payments[0]['recorded_by']['id']);
    }

    // ─── 3. TRACKING MATRIX ──────────────────────────────────────────────────

    /** @test */
    public function e2e_project_tracking_update_status_timestamp_admin_and_customer_view(): void
    {
        Sanctum::actingAs($this->admin, ['role:admin']);
        $bookingService = app(BookingService::class);
        $booking = $bookingService->createBooking([
            'customer_id'  => $this->customerA->id,
            'location_id'  => $this->location->id,
            'field_id'     => $this->field->id,
            'package_id'   => $this->package->id,
            'event_name'   => 'Project Tracking Master Test',
            'booking_date' => '2026-11-20',
            'start_time'   => '09:00',
            'end_time'     => '11:00',
            'subtotal'     => 2_000_000,
        ], $this->admin->id);

        $bookingService->confirmBooking($booking, $this->admin->id);

        // A. Admin updates tracking status to 'shooting_berlangsung'
        $updateResp = $this->postJson("/api/projects/{$booking->id}/tracking", [
            'status' => 'shooting_berlangsung',
            'title'  => 'Shooting Berlangsung',
            'notes'  => 'Tim kameramen sudah di lokasi',
        ]);

        $updateResp->assertCreated()
                   ->assertJsonPath('data.status', 'shooting_berlangsung')
                   ->assertJsonPath('data.created_by.id', $this->admin->id);

        $this->assertNotNull($updateResp->json('data.tracked_at'));

        // B. Admin views project tracking timeline
        $adminViewResp = $this->getJson("/api/projects/{$booking->id}/tracking");
        $adminViewResp->assertOk()
                      ->assertJsonPath('success', true);

        $timeline = $adminViewResp->json('data.timeline');
        $shootingStep = collect($timeline)->firstWhere('status', 'shooting_berlangsung');
        $this->assertEquals('active', $shootingStep['state']);
        $this->assertNotNull($shootingStep['tracked_at']);

        // C. Customer A views project tracking in customer portal
        Sanctum::actingAs($this->customerA, ['role:customer']);
        $customerViewResp = $this->getJson("/api/customer/projects/{$booking->id}/tracking");
        $customerViewResp->assertOk()
                         ->assertJsonPath('success', true);
    }

    // ─── 4. VIDEO DELIVERY MATRIX ────────────────────────────────────────────

    /** @test */
    public function e2e_video_delivery_add_edit_and_customer_access(): void
    {
        Sanctum::actingAs($this->admin, ['role:admin']);
        $bookingService = app(BookingService::class);
        $booking = $bookingService->createBooking([
            'customer_id'  => $this->customerA->id,
            'location_id'  => $this->location->id,
            'field_id'     => $this->field->id,
            'package_id'   => $this->package->id,
            'event_name'   => 'Video Delivery Master Test',
            'booking_date' => '2026-11-25',
            'start_time'   => '16:00',
            'end_time'     => '18:00',
            'subtotal'     => 2_000_000,
        ], $this->admin->id);

        // A. Admin adds video result
        $addVideoResp = $this->postJson("/api/projects/{$booking->id}/results", [
            'title'       => 'Full Match Highlight 4K',
            'description' => 'Drive folder berisi video mentah & highlight edited',
            'platform'    => 'google_drive',
            'url'         => 'https://drive.google.com/drive/folders/e2e-test-folder',
            'status'      => 'ready',
        ]);

        $addVideoResp->assertCreated();
        $videoId = $addVideoResp->json('data.id');

        // B. Admin edits video result (mark as delivered)
        $editVideoResp = $this->patchJson("/api/projects/{$booking->id}/results/{$videoId}", [
            'status' => 'delivered',
            'notes'  => 'Telah dikirimkan via WA',
        ]);

        $editVideoResp->assertOk()
                      ->assertJsonPath('data.status', 'delivered');

        // C. Customer A accesses own video results via customer portal
        Sanctum::actingAs($this->customerA, ['role:customer']);
        $customerVideoResp = $this->getJson('/api/customer/results');
        $customerVideoResp->assertOk();
        $results = $customerVideoResp->json('data.data');
        $found = collect($results)->firstWhere('id', $videoId);
        $this->assertNotNull($found);
        $this->assertEquals('https://drive.google.com/drive/folders/e2e-test-folder', $found['url']);
    }

    // ─── 5. STRICT CUSTOMER AUTHORIZATION ISOLATION MATRIX ───────────────────

    /** @test */
    public function e2e_strict_customer_isolation_prevents_customer_a_from_accessing_customer_b_data(): void
    {
        Sanctum::actingAs($this->admin, ['role:admin']);
        $bookingService = app(BookingService::class);

        // Create booking for Customer B
        $bookingB = $bookingService->createBooking([
            'customer_id'  => $this->customerB->id,
            'location_id'  => $this->location->id,
            'field_id'     => $this->field->id,
            'package_id'   => $this->package->id,
            'event_name'   => 'Private Event of Customer B',
            'booking_date' => '2026-12-01',
            'start_time'   => '10:00',
            'end_time'     => '12:00',
            'subtotal'     => 2_000_000,
        ], $this->admin->id);

        $bookingService->confirmBooking($bookingB, $this->admin->id);
        $invoiceB = $bookingB->fresh()->invoice;

        // Add video result for Customer B
        $videoB = VideoResult::create([
            'booking_id'  => $bookingB->id,
            'title'       => 'Secret Match Customer B',
            'platform'    => 'youtube',
            'url'         => 'https://youtube.com/watch?v=secretB',
            'status'      => 'ready',
            'uploaded_at' => now(),
        ]);

        // Switch actor to Customer A
        Sanctum::actingAs($this->customerA, ['role:customer']);

        // 1. Customer A CANNOT access Booking of Customer B (404)
        $this->getJson("/api/customer/bookings/{$bookingB->id}")
             ->assertStatus(404)
             ->assertJsonPath('success', false);

        // 2. Customer A CANNOT access Invoice of Customer B (404)
        $this->getJson("/api/customer/invoices/{$invoiceB->id}")
             ->assertStatus(404)
             ->assertJsonPath('success', false);

        // 3. Customer A CANNOT access Project Tracking of Customer B (404)
        $this->getJson("/api/customer/projects/{$bookingB->id}/tracking")
             ->assertStatus(404)
             ->assertJsonPath('success', false);

        // 4. Customer A CANNOT view Video Results of Customer B in results list
        $customerAResultsResp = $this->getJson('/api/customer/results');
        $customerAResultsResp->assertOk();
        $aResults = $customerAResultsResp->json('data.data');
        $foundBVideo = collect($aResults)->firstWhere('id', $videoB->id);
        $this->assertNull($foundBVideo);

        // 5. Customer A CANNOT perform Admin actions (Customer CANNOT record payment / update tracking)
        $this->postJson('/api/payments', ['invoice_id' => $invoiceB->id, 'amount' => 500000])
             ->assertStatus(403);

        $this->postJson("/api/projects/{$bookingB->id}/tracking", ['status' => 'selesai'])
             ->assertStatus(403);
    }
}
