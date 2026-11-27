<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('technicians', function (Blueprint $table) {
            $table->string('id', 36)->primary();
            $table->string('employee_id', 36)->unique();
            $table->string('specialty', 100)->nullable();
            $table->unsignedInteger('max_active_tickets')->default(5);
            $table->boolean('is_active')->default(true);
            $table->timestamps();

            $table->foreign('employee_id')
                ->references('id')
                ->on('employees')
                ->cascadeOnDelete();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('technicians');
    }
};
