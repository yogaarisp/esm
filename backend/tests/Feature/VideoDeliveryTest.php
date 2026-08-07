<?php

namespace Tests\Feature;

use App\Models\Booking;
use App\Models\Customer;
use App\Models\Field;
use App\Models\Location;
use App\Models\ServicePackage;
use App\Models\User;
use App\Models\VideoResult;
use App\Services\BookingService;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Illuminate\Support\Facades\Hash;
use Tests\TestCase;

/**
 * Phase 6 — Video Delivery Test Suite
 *
 * Tests cover:
 *   - Admin create video result (Google Drive, YouTube, Other link, title, desc, thumbnail, status, uploaded_at, delivered_at)
 *   - Admin update and delete video result
 *   - Customer view ONLY own video results (status ready/delivered, drafts hidden)
 *   - Customer restricted from viewing other customer's videos
 *   - Copy customer message API follows PRD template format
 */
class VideoDeliveryTest extends TestCase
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
            'email'    => 'admin_vid_' . uniqid() . '@enwaysport.com',
            'password' => Hash::make('password123'),
            'role'     => 'admin',
            'status'   => 'active',
        ]);
        $this->adminToken = $this->admin->createToken('admin-token', ['role:admin'])->plainTextToken;

        // Main Customer
        $this->customer = Customer::create([
            'customer_code' => 'CUS-VID-' . rand(1000, 9999),
            'name'          => 'Budi Santoso',
            'email'         => 'cust_vid_' . uniqid() . '@example.com',
            'phone'         => '081333444555',
            'status'        => 'active',
        ]);
        $this->customerToken = $this->customer->createToken('customer-token', ['role:customer'])->plainTextToken;

        // Other Customer
        $this->otherCustomer = Customer::create([
            'customer_code' => 'CUS-VID-' . rand(1000, 9999),
            'name'          => 'Other Customer',
            'email'         => 'other_vid_' . uniqid() . '@example.com',
            'phone'         => '081777888999',
            'status'        => 'active',
        ]);
        $this->otherCustomerToken = $this->otherCustomer->createToken('other-token', ['role:customer'])->plainTextToken;

        // Master Data
        $this->location = Location::create([
            'name'   => 'GOR Futsal Video ' . uniqid(),
            'status' => 'active',
        ]);

        $this->field = Field::create([
            'location_id' => $this->location->id,
            'name'        => 'Lapangan ' . uniqid(),
            'status'      => 'active',
        ]);

        $this->package = ServicePackage::create([
            'name'         => 'Paket High Definition Video',
            'service_type' => 'videografi',
            'price'        => 4_000_000,
            'status'       => 'active',
        ]);

        // Create Booking
        $bookingService = app(BookingService::class);
        $this->booking  = $bookingService->createBooking([
            'customer_id'  => $this->customer->id,
            'location_id'  => $this->location->id,
            'field_id'     => $this->field->id,
            'package_id'   => $this->package->id,
            'event_name'   => 'Turnamen Futsal Cup 2026',
            'booking_date' => '2026-12-01',
            'start_time'   => '14:00:00',
            'end_time'     => '16:00:00',
            'subtotal'     => 4_000_000,
            'discount'     => 0,
        ], $this->admin->id);
    }

    // ─── Tests ───────────────────────────────────────────────────────────────

    /** @test */
    public function admin_can_create_video_result_with_full_details(): void
    {
        $payload = [
            'platform'      => VideoResult::PLATFORM_GOOGLE_DRIVE,
            'title'         => 'Highlight Full Match - Babak 1 & 2',
            'description'   => 'Video resolusi 4K 60fps dengan sound efek.',
            'url'           => 'https://drive.google.com/file/d/123456789/view',
            'thumbnail_url' => 'https://images.unsplash.com/photo-1574629810360-7efbbe195018',
            'status'        => VideoResult::STATUS_DELIVERED,
        ];

        $response = $this->withToken($this->adminToken)
                         ->postJson("/api/projects/{$this->booking->id}/results", $payload);

        $response->assertCreated()
                 ->assertJsonPath('success', true)
                 ->assertJsonPath('data.title', $payload['title'])
                 ->assertJsonPath('data.platform', VideoResult::PLATFORM_GOOGLE_DRIVE)
                 ->assertJsonPath('data.status', VideoResult::STATUS_DELIVERED);

        $this->assertDatabaseHas('video_results', [
            'booking_id' => $this->booking->id,
            'title'      => $payload['title'],
            'url'        => $payload['url'],
        ]);
    }

    /** @test */
    public function admin_can_update_and_delete_video_result(): void
    {
        $video = VideoResult::create([
            'booking_id' => $this->booking->id,
            'title'      => 'Initial Video Title',
            'platform'   => 'youtube',
            'url'        => 'https://youtube.com/watch?v=abcdef',
            'status'     => 'draft',
        ]);

        // Update
        $updateResponse = $this->withToken($this->adminToken)->patchJson("/api/projects/{$this->booking->id}/results/{$video->id}", [
            'title'  => 'Updated Video Title',
            'status' => 'ready',
        ]);
        $updateResponse->assertOk()->assertJsonPath('data.title', 'Updated Video Title');

        // Delete
        $deleteResponse = $this->withToken($this->adminToken)->deleteJson("/api/projects/{$this->booking->id}/results/{$video->id}");
        $deleteResponse->assertOk();

        $this->assertDatabaseMissing('video_results', ['id' => $video->id]);
    }

    /** @test */
    public function customer_can_only_view_own_ready_or_delivered_videos(): void
    {
        // 1. Ready video for main customer
        $videoReady = VideoResult::create([
            'booking_id'  => $this->booking->id,
            'title'       => 'Ready Video for Customer',
            'platform'    => 'google_drive',
            'url'         => 'https://drive.google.com/ready',
            'status'      => VideoResult::STATUS_READY,
            'uploaded_at' => now(),
        ]);

        // 2. Draft video (should be hidden from customer)
        VideoResult::create([
            'booking_id'  => $this->booking->id,
            'title'       => 'Internal Draft Video',
            'platform'    => 'youtube',
            'url'         => 'https://youtube.com/draft',
            'status'      => VideoResult::STATUS_DRAFT,
            'uploaded_at' => now(),
        ]);

        // Customer fetches results
        $response = $this->withToken($this->customerToken)
                         ->getJson('/api/customer/results');

        $response->assertOk();
        $titles = collect($response->json('data.data'))->pluck('title')->toArray();

        $this->assertContains('Ready Video for Customer', $titles);
        $this->assertNotContains('Internal Draft Video', $titles);
    }

    /** @test */
    public function other_customer_cannot_see_main_customers_videos(): void
    {
        VideoResult::create([
            'booking_id'  => $this->booking->id,
            'title'       => 'Private Video Budi',
            'platform'    => 'google_drive',
            'url'         => 'https://drive.google.com/budi',
            'status'      => VideoResult::STATUS_DELIVERED,
            'uploaded_at' => now(),
        ]);

        // Other customer fetches results
        $response = $this->withToken($this->otherCustomerToken)
                         ->getJson('/api/customer/results');

        $response->assertOk();
        $titles = collect($response->json('data.data'))->pluck('title')->toArray();

        $this->assertNotContains('Private Video Budi', $titles);
    }

    /** @test */
    public function admin_can_generate_copy_customer_message(): void
    {
        VideoResult::create([
            'booking_id'  => $this->booking->id,
            'title'       => 'Highlight Video HD',
            'platform'    => 'google_drive',
            'url'         => 'https://drive.google.com/highlight',
            'status'      => VideoResult::STATUS_READY,
            'uploaded_at' => now(),
        ]);

        $response = $this->withToken($this->adminToken)
                         ->getJson("/api/projects/{$this->booking->id}/copy-message");

        $response->assertOk()
                 ->assertJsonPath('success', true);

        $message = $response->json('data.message');

        $this->assertStringContainsString('Halo Budi Santoso', $message);
        $this->assertStringContainsString('Turnamen Futsal Cup 2026', $message);
        $this->assertStringContainsString('• Highlight Video HD: https://drive.google.com/highlight', $message);
        $this->assertStringContainsString('Enway Sport', $message);
    }
}
