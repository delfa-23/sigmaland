<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('residential_blocks', function (Blueprint $table) {
            $table->id();
            $table->foreignId('property_id')->constrained()->cascadeOnDelete();
            $table->string('name', 80);
            $table->timestamps();

            $table->unique(['property_id', 'name']);
        });

        Schema::create('residential_lots', function (Blueprint $table) {
            $table->id();
            $table->foreignId('residential_block_id')->constrained()->cascadeOnDelete();
            $table->string('lot_number', 40);
            $table->enum('status', ['Tersedia', 'Terpesan', 'Terjual'])->default('Tersedia');
            $table->unsignedBigInteger('price');
            $table->unsignedInteger('land_area');
            $table->unsignedInteger('building_area');
            $table->unsignedInteger('bedrooms')->default(0);
            $table->unsignedInteger('bathrooms')->default(0);
            $table->decimal('x_coordinate', 5, 2)->nullable();
            $table->decimal('y_coordinate', 5, 2)->nullable();
            $table->timestamps();

            $table->unique(['residential_block_id', 'lot_number']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('residential_lots');
        Schema::dropIfExists('residential_blocks');
    }
};
