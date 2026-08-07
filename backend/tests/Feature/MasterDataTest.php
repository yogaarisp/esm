<?php

namespace Tests\Feature;

use App\Models\Customer;
use App\Models\Field;
use App\Models\Location;
use App\Models\ServicePackage;
use App\Models\User;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Illuminate\Support\Facades\Hash;
use Tests\TestCase;

class MasterDataTest extends TestCase
{
    use DatabaseTransactions;

    protected User $admin;
    protected string $adminToken;

    protected function setUp(): void
    {
        parent::setUp();

        $this->admin = User::factory()->create([
            'email'    => 'admin_master_' . uniqid() . '@enwaysport.com',
            'password' => Hash::make('password123'),
            'role'     => 'admin',
            'status'   => 'active',
        ]);

        $this->adminToken = $this->admin->createToken('admin-token', ['role:admin'])->plainTextToken;
    }

    protected function authHeaders(): array
    {
        return [
            'Authorization' => 'Bearer ' . $this->adminToken,
            'Accept'        => 'application/json',
        ];
    }

    /* ─── Customer Tests ─────────────────────────────────────────────────── */

    public function test_admin_can_create_customer()
    {
        $payload = [
            'name'     => 'Budi Test Master',
            'email'    => 'budi_master_' . uniqid() . '@example.com',
            'phone'    => '081299990000',
            'whatsapp' => '081299990000',
            'address'  => 'Jl. Testing No. 123',
            'status'   => 'active',
        ];

        $response = $this->withHeaders($this->authHeaders())
            ->postJson('/api/customers', $payload);

        $response->assertStatus(201)
            ->assertJson([
                'success' => true,
                'message' => 'Customer berhasil ditambahkan.',
            ])
            ->assertJsonPath('data.name', 'Budi Test Master');

        $this->assertDatabaseHas('customers', [
            'name'  => 'Budi Test Master',
            'phone' => '081299990000',
        ]);
    }

    public function test_admin_can_list_and_search_customers()
    {
        Customer::create([
            'customer_code' => 'CUS-TEST-SEARCH',
            'name'          => 'UniqCustomerSearchTarget',
            'email'         => 'search_target_' . uniqid() . '@example.com',
            'phone'         => '08999888777',
            'status'        => 'active',
        ]);

        $response = $this->withHeaders($this->authHeaders())
            ->getJson('/api/customers?search=UniqCustomerSearchTarget');

        $response->assertStatus(200)
            ->assertJson([
                'success' => true,
            ])
            ->assertJsonPath('data.total', 1);
    }

    public function test_admin_can_update_customer()
    {
        $customer = Customer::create([
            'customer_code' => 'CUS-UPDATE-001',
            'name'          => 'Original Name',
            'email'         => 'orig_' . uniqid() . '@example.com',
            'status'        => 'active',
        ]);

        $response = $this->withHeaders($this->authHeaders())
            ->putJson('/api/customers/' . $customer->id, [
                'name'  => 'Updated Name',
                'phone' => '087711223344',
            ]);

        $response->assertStatus(200)
            ->assertJsonPath('data.name', 'Updated Name');

        $this->assertDatabaseHas('customers', [
            'id'   => $customer->id,
            'name' => 'Updated Name',
        ]);
    }

    public function test_admin_can_delete_customer()
    {
        $customer = Customer::create([
            'customer_code' => 'CUS-DEL-001',
            'name'          => 'To Be Deleted',
            'email'         => 'del_' . uniqid() . '@example.com',
            'status'        => 'active',
        ]);

        $response = $this->withHeaders($this->authHeaders())
            ->deleteJson('/api/customers/' . $customer->id);

        $response->assertStatus(200);
        $this->assertSoftDeleted('customers', ['id' => $customer->id]);
    }

    /* ─── Location & Field Tests ────────────────────────────────────────── */

    public function test_admin_can_create_location_and_fields()
    {
        $locationResp = $this->withHeaders($this->authHeaders())
            ->postJson('/api/locations', [
                'name'        => 'GOR Futsal Utama',
                'address'     => 'Jl. Olahraga No. 10',
                'description' => 'GOR Lapangan Futsal Karpet Vinyl',
                'status'      => 'active',
            ]);

        $locationResp->assertStatus(201);
        $locationId = $locationResp->json('data.id');

        $fieldResp = $this->withHeaders($this->authHeaders())
            ->postJson('/api/fields', [
                'location_id' => $locationId,
                'name'        => 'Lapangan A (Vinyl)',
                'description' => 'Lapangan Standar Internasional',
                'status'      => 'active',
            ]);

        $fieldResp->assertStatus(201)
            ->assertJsonPath('data.location_id', $locationId);

        $this->assertDatabaseHas('locations', ['id' => $locationId, 'name' => 'GOR Futsal Utama']);
        $this->assertDatabaseHas('fields', ['name' => 'Lapangan A (Vinyl)', 'location_id' => $locationId]);
    }

    public function test_admin_can_filter_fields_by_location()
    {
        $loc1 = Location::create(['name' => 'Loc 1', 'status' => 'active']);
        $loc2 = Location::create(['name' => 'Loc 2', 'status' => 'active']);

        Field::create(['location_id' => $loc1->id, 'name' => 'Field 1A', 'status' => 'active']);
        Field::create(['location_id' => $loc2->id, 'name' => 'Field 2A', 'status' => 'active']);

        $response = $this->withHeaders($this->authHeaders())
            ->getJson('/api/fields?location_id=' . $loc1->id);

        $response->assertStatus(200)
            ->assertJsonPath('data.total', 1)
            ->assertJsonPath('data.data.0.name', 'Field 1A');
    }

    /* ─── Service Package Tests ─────────────────────────────────────────── */

    public function test_admin_can_crud_service_package()
    {
        // 1. Create
        $createResp = $this->withHeaders($this->authHeaders())
            ->postJson('/api/packages', [
                'name'         => 'Paket Platinum HD',
                'service_type' => 'Video + Live Streaming',
                'description'  => 'Liputan 4 Kamera Multi-angle',
                'duration'     => 180,
                'price'        => 2500000,
                'status'       => 'active',
            ]);

        $createResp->assertStatus(201)
            ->assertJsonPath('data.name', 'Paket Platinum HD');

        $packageId = $createResp->json('data.id');

        // 2. Read / Filter
        $listResp = $this->withHeaders($this->authHeaders())
            ->getJson('/api/packages?search=Platinum');

        $listResp->assertStatus(200)
            ->assertJsonPath('data.total', 1);

        // 3. Update
        $updateResp = $this->withHeaders($this->authHeaders())
            ->putJson('/api/packages/' . $packageId, [
                'name'  => 'Paket Platinum HD Super',
                'price' => 2800000,
            ]);

        $updateResp->assertStatus(200);
        $this->assertEquals(2800000, $updateResp->json('data.price'));

        // 4. Delete
        $delResp = $this->withHeaders($this->authHeaders())
            ->deleteJson('/api/packages/' . $packageId);

        $delResp->assertStatus(200);
        $this->assertSoftDeleted('service_packages', ['id' => $packageId]);
    }
}
