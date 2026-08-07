<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('bookings', function (Blueprint $table) {
            $table->id();
            $table->string('booking_number')->unique();
            $table->foreignId('customer_id')->constrained('customers');
            $table->foreignId('location_id')->constrained('locations');
            $table->foreignId('field_id')->constrained('fields');
            $table->foreignId('package_id')->constrained('service_packages');
            $table->string('event_name');
            $table->date('booking_date');
            $table->time('start_time');
            $table->time('end_time');
            $table->decimal('subtotal', 15, 2)->default(0);
            $table->decimal('discount', 15, 2)->default(0);
            $table->decimal('total', 15, 2)->default(0);
            $table->string('booking_status')->default('draft');
            // draft, menunggu_konfirmasi, dikonfirmasi, berlangsung, selesai, dibatalkan
            $table->string('payment_status')->default('belum_bayar');
            // belum_bayar, dp, lunas
            $table->text('notes')->nullable();
            $table->timestamps();

            $table->index('booking_number');
            $table->index('customer_id');
            $table->index('location_id');
            $table->index('field_id');
            $table->index('booking_date');
            $table->index('booking_status');
            // Composite index for conflict check
            $table->index(['field_id', 'booking_date', 'start_time', 'end_time'], 'idx_conflict_check');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('bookings');
    }
};
