<?php

namespace Database\Seeders;

use App\Models\Customer;
use App\Models\Field;
use App\Models\Location;
use App\Models\ServicePackage;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

class DemoDataSeeder extends Seeder
{
    public function run(): void
    {
        // Locations & Fields
        $locations = [
            [
                'name'        => 'GOR Serbaguna A',
                'address'     => 'Jl. Olahraga No. 1, Jakarta',
                'description' => 'Gedung olahraga serbaguna dengan kapasitas besar',
                'fields'      => ['Lapangan Utama', 'Lapangan Cadangan'],
            ],
            [
                'name'        => 'Stadion Mini B',
                'address'     => 'Jl. Stadion No. 5, Bogor',
                'description' => 'Stadion mini untuk pertandingan skala menengah',
                'fields'      => ['Field 1', 'Field 2', 'Field 3'],
            ],
            [
                'name'        => 'Arena Indoor C',
                'address'     => 'Jl. Arena No. 10, Depok',
                'description' => 'Arena indoor ber-AC',
                'fields'      => ['Hall A', 'Hall B'],
            ],
        ];

        foreach ($locations as $locData) {
            $fields = $locData['fields'];
            unset($locData['fields']);

            $location = Location::firstOrCreate(['name' => $locData['name']], $locData);

            foreach ($fields as $fieldName) {
                Field::firstOrCreate(
                    ['location_id' => $location->id, 'name' => $fieldName],
                    ['status' => 'active']
                );
            }
        }

        // Service Packages
        $packages = [
            [
                'name'         => 'Paket Video Basic',
                'service_type' => 'Video Documentation',
                'description'  => 'Dokumentasi video standard, 1 kamera, durasi hingga 2 jam',
                'duration'     => 120,
                'price'        => 500000,
            ],
            [
                'name'         => 'Paket Video Premium',
                'service_type' => 'Video Documentation',
                'description'  => 'Dokumentasi video premium, 2 kamera, editing profesional',
                'duration'     => 180,
                'price'        => 1200000,
            ],
            [
                'name'         => 'Paket Live Streaming Basic',
                'service_type' => 'Live Streaming',
                'description'  => 'Live streaming ke YouTube/Facebook, 1 kamera',
                'duration'     => 120,
                'price'        => 750000,
            ],
            [
                'name'         => 'Paket Live Streaming Pro',
                'service_type' => 'Live Streaming',
                'description'  => 'Live streaming multi-kamera, grafis profesional',
                'duration'     => 240,
                'price'        => 2000000,
            ],
            [
                'name'         => 'Paket Komplit Video + Live',
                'service_type' => 'Video + Live Streaming',
                'description'  => 'Kombinasi dokumentasi video dan live streaming lengkap',
                'duration'     => 240,
                'price'        => 2500000,
            ],
        ];

        foreach ($packages as $pkg) {
            ServicePackage::firstOrCreate(['name' => $pkg['name']], $pkg);
        }

        // Demo Customers
        $customers = [
            [
                'name'      => 'Budi Santoso',
                'email'     => 'budi@example.com',
                'phone'     => '081234567890',
                'whatsapp'  => '081234567890',
                'address'   => 'Jl. Merdeka No. 10, Jakarta',
                'password'  => Hash::make('password'),
                'status'    => 'active',
            ],
            [
                'name'      => 'Sari Dewi',
                'email'     => 'sari@example.com',
                'phone'     => '087654321098',
                'whatsapp'  => '087654321098',
                'address'   => 'Jl. Melati No. 5, Bogor',
                'password'  => Hash::make('password'),
                'status'    => 'active',
            ],
        ];

        foreach ($customers as $custData) {
            $existing = Customer::where('email', $custData['email'])->first();
            if (!$existing) {
                $custData['customer_code'] = Customer::generateCode();
                Customer::create($custData);
            }
        }

        $this->command->info('Demo data seeded: locations, fields, packages, customers.');
        $this->command->info('Customer login: budi@example.com / password');
    }
}
