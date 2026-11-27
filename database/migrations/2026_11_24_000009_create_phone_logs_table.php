<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('phone_logs', function (Blueprint $table) {
            $table->string('id', 36)->primary();
            $table->date('log_date');
            $table->string('log_time', 10);
            $table->string('caller', 150)->nullable();
            $table->string('caller_number', 50)->nullable();
            $table->string('destination', 150)->nullable();
            $table->string('destination_number', 50)->nullable();
            $table->text('description')->nullable();
            $table->string('officer_id', 36);
            $table->timestamps();

            $table->foreign('officer_id')
                ->references('id')
                ->on('employees')
                ->cascadeOnDelete();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('phone_logs');
    }
};
