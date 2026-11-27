<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('tickets', function (Blueprint $table) {
            $table->string('id', 36)->primary();
            $table->string('code', 100)->unique();
            $table->string('title', 255);
            $table->string('reporter', 150)->nullable();
            $table->string('reporter_employee_id', 36)->nullable();
            $table->string('department', 100)->nullable();
            $table->string('area', 100)->nullable();
            $table->string('category_id', 36)->nullable();
            $table->string('technician_id', 36)->nullable();
            $table->string('priority', 20)->default('Medium');
            $table->string('status', 20)->default('Pending');
            $table->text('description')->nullable();
            $table->string('attachment_path', 255)->nullable();
            $table->string('created_by', 36)->nullable();
            $table->timestamp('closed_at')->nullable();
            $table->timestamps();

            $table->foreign('reporter_employee_id')
                ->references('id')
                ->on('employees')
                ->nullOnDelete();

            $table->foreign('category_id')
                ->references('id')
                ->on('problem_categories')
                ->nullOnDelete();

            $table->foreign('technician_id')
                ->references('id')
                ->on('technicians')
                ->nullOnDelete();

            $table->foreign('created_by')
                ->references('id')
                ->on('profiles')
                ->nullOnDelete();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('tickets');
    }
};
