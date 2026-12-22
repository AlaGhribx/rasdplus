<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('reports', function (Blueprint $table) {
            $table->id();
            $table->string('reference_code', 40)->unique();
            $table->string('title', 150);
            $table->text('description');
            $table->string('image_path')->nullable();
            $table->decimal('latitude', 10, 7);
            $table->decimal('longitude', 10, 7);
            $table->string('address')->nullable();
            $table->enum('status', ['received', 'in_progress', 'resolved', 'rejected'])->default('received');
            $table->enum('priority', ['low', 'medium', 'high'])->default('medium');
            $table->unsignedInteger('upvotes_count')->default(0);
            $table->foreignId('user_id')->nullable()->constrained()->nullOnDelete();
            $table->foreignId('service_id')->constrained()->restrictOnDelete();
            $table->foreignId('assigned_agent_id')->nullable()->constrained('users')->nullOnDelete();
            $table->foreignId('duplicate_of_id')->nullable()->constrained('reports')->nullOnDelete();
            $table->timestamp('resolved_at')->nullable();
            $table->timestamps();

            $table->index(['status', 'created_at']);
            // Narrows duplicate detection to one service and a latitude band.
            $table->index(['service_id', 'status', 'latitude']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('reports');
    }
};
