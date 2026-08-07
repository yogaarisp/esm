<?php

namespace Database\Seeders;

use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

class AdminSeeder extends Seeder
{
    public function run(): void
    {
        User::updateOrCreate(
            ['email' => 'admin@enwaysport.com'],
            [
                'name'     => 'Admin Enway Sport',
                'email'    => 'admin@enwaysport.com',
                'password' => Hash::make('password'),
                'role'     => 'admin',
                'status'   => 'active',
            ]
        );

        $this->command->info('Admin user created: admin@enwaysport.com / password');
    }
}
