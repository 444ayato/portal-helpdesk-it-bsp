<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('secretaries', function (Blueprint $table) {
            $table->string('id', 36)->primary();
            $table->string('name', 150);
            $table->string('badge', 50)->nullable();
            $table->string('ext', 50)->nullable();
            $table->string('hp', 50)->nullable();
            $table->string('jabatan', 100)->nullable();
            $table->string('department', 100)->nullable();
            $table->string('area', 100)->nullable();
            $table->boolean('is_active')->default(true);
            $table->string('employee_id', 36)->nullable();
            $table->timestamps();

            $table->foreign('employee_id')
                ->references('id')
                ->on('employees')
                ->nullOnDelete();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('secretaries');
    }
};
