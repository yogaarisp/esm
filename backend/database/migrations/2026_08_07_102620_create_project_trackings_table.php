<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('project_trackings', function (Blueprint $table) {
            $table->id();
            $table->foreignId('booking_id')->constrained('bookings');
            $table->string('status');
            // booking_dikonfirmasi, shooting_berlangsung, shooting_selesai,
            // proses_editing, review_internal, upload_hasil, selesai
            $table->string('title');
            $table->text('notes')->nullable();
            $table->timestamp('tracked_at');
            $table->foreignId('created_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamps();

            $table->index('booking_id');
            $table->index('tracked_at');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('project_trackings');
    }
};
