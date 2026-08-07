<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('service_packages', function (Blueprint $table) {
            $table->id();
            $table->string('name');
            $table->string('service_type'); // Video Documentation, Live Streaming, Video + Live Streaming
            $table->text('description')->nullable();
            $table->integer('duration')->nullable()->comment('Duration in minutes');
            $table->decimal('price', 15, 2)->default(0);
            $table->string('status')->default('active'); // active, inactive
            $table->timestamps();
            $table->softDeletes();

            $table->index('status');
            $table->index('service_type');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('service_packages');
    }
};
