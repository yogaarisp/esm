<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('video_results', function (Blueprint $table) {
            $table->id();
            $table->foreignId('booking_id')->constrained('bookings');
            $table->string('title');
            $table->text('description')->nullable();
            $table->string('platform'); // google_drive, youtube, other
            $table->text('url');
            $table->text('thumbnail_url')->nullable();
            $table->string('status')->default('draft'); // draft, ready, delivered
            $table->timestamp('uploaded_at')->nullable();
            $table->timestamp('delivered_at')->nullable();
            $table->text('notes')->nullable();
            $table->timestamps();

            $table->index('booking_id');
            $table->index('status');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('video_results');
    }
};
