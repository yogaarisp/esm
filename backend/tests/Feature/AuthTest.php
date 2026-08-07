<?php

namespace Tests\Feature;

use App\Models\Customer;
use App\Models\User;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Illuminate\Support\Facades\Hash;
use Tests\TestCase;

class AuthTest extends TestCase
{
    use DatabaseTransactions;

    public function test_admin_can_login_with_valid_credentials()
    {
        $admin = User::factory()->create([
            'email'    => 'test_admin_login@enwaysport.com',
            'password' => Hash::make('password123'),
            'role'     => 'admin',
            'status'   => 'active',
        ]);

        $response = $this->postJson('/api/auth/login', [
            'email'    => 'test_admin_login@enwaysport.com',
            'password' => 'password123',
        ]);

        $response->assertStatus(200)
            ->assertJson([
                'success' => true,
                'message' => 'Login berhasil.',
            ])
            ->assertJsonStructure([
                'data' => [
                    'user'  => ['id', 'name', 'email', 'role'],
                    'token',
                ],
            ]);
    }

    public function test_admin_login_fails_with_invalid_credentials()
    {
        User::factory()->create([
            'email'    => 'test_admin_fail@enwaysport.com',
            'password' => Hash::make('password123'),
            'role'     => 'admin',
        ]);

        $response = $this->postJson('/api/auth/login', [
            'email'    => 'test_admin_fail@enwaysport.com',
            'password' => 'wrongpassword',
        ]);

        $response->assertStatus(422)
            ->assertJsonValidationErrors(['email']);
    }

    public function test_customer_can_login_with_valid_credentials()
    {
        $customer = Customer::create([
            'customer_code' => 'CUST-TEST-001',
            'name'          => 'Budi Test',
            'email'         => 'budi_test@example.com',
            'phone'         => '08123456789',
            'password'      => Hash::make('customer123'),
            'status'        => 'active',
        ]);

        $response = $this->postJson('/api/auth/customer/login', [
            'email'    => 'budi_test@example.com',
            'password' => 'customer123',
        ]);

        $response->assertStatus(200)
            ->assertJson([
                'success' => true,
                'message' => 'Login berhasil.',
            ])
            ->assertJsonStructure([
                'data' => [
                    'customer' => ['id', 'customer_code', 'name', 'email', 'phone'],
                    'token',
                ],
            ]);
    }

    public function test_customer_cannot_access_admin_routes()
    {
        $customer = Customer::create([
            'customer_code' => 'CUST-002',
            'name'          => 'Customer Restricted',
            'email'         => 'restricted@example.com',
            'phone'         => '08123456780',
            'password'      => Hash::make('password123'),
            'status'        => 'active',
        ]);

        $token = $customer->createToken('customer-token', ['role:customer'])->plainTextToken;

        $response = $this->withHeader('Authorization', 'Bearer ' . $token)
            ->getJson('/api/dashboard');

        $response->assertStatus(403)
            ->assertJson([
                'success' => false,
                'message' => 'Akses ditolak. Diperlukan hak admin.',
            ]);
    }

    public function test_admin_can_get_me_profile()
    {
        $admin = User::factory()->create([
            'email'    => 'admin_profile@enwaysport.com',
            'password' => Hash::make('password123'),
            'role'     => 'admin',
            'status'   => 'active',
        ]);

        $token = $admin->createToken('admin-token', ['role:admin'])->plainTextToken;

        $response = $this->withHeader('Authorization', 'Bearer ' . $token)
            ->getJson('/api/me');

        $response->assertStatus(200)
            ->assertJson([
                'success' => true,
                'data'    => [
                    'type' => 'admin',
                    'user' => [
                        'id'    => $admin->id,
                        'email' => 'admin_profile@enwaysport.com',
                        'role'  => 'admin',
                    ],
                ],
            ]);
    }
}
