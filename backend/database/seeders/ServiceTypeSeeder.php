<?php

namespace Database\Seeders;

use App\Models\ServiceType;
use Illuminate\Database\Seeder;

class ServiceTypeSeeder extends Seeder
{
    public function run(): void
    {
        $types = [
            [
                'name'        => 'Video Documentation',
                'description' => 'Layanan dokumentasi video kegiatan olahraga secara profesional',
                'status'      => 'active',
                'sort_order'  => 1,
            ],
            [
                'name'        => 'Live Streaming',
                'description' => 'Layanan live streaming kegiatan olahraga ke platform YouTube/Facebook',
                'status'      => 'active',
                'sort_order'  => 2,
            ],
            [
                'name'        => 'Video + Live Streaming',
                'description' => 'Paket lengkap dokumentasi video sekaligus live streaming',
                'status'      => 'active',
                'sort_order'  => 3,
            ],
        ];

        foreach ($types as $type) {
            ServiceType::firstOrCreate(['name' => $type['name']], $type);
        }

        $this->command->info('Service types seeded: ' . count($types) . ' records.');
    }
}
