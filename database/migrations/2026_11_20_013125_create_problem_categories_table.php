<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('problem_categories', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->string('name', 100)->unique();
            $table->text('description')->nullable();
            $table->timestamps();
        });

        if (Schema::hasTable('tickets') && !Schema::hasColumn('tickets', 'category_id')) {
            Schema::table('tickets', function (Blueprint $table) {
                $table->string('category_id', 36)
                    ->nullable()
                    ->after('area');

                $table->foreign('category_id')
                    ->references('id')
                    ->on('problem_categories')
                    ->nullOnDelete();
            });
        }
    }

    public function down(): void
    {
        if (Schema::hasTable('tickets') && Schema::hasColumn('tickets', 'category_id')) {
            Schema::table('tickets', function (Blueprint $table) {
                $table->dropForeign(['category_id']);
                $table->dropColumn('category_id');
            });
        }

        Schema::dropIfExists('problem_categories');
    }
};
