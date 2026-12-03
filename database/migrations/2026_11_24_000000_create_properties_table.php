<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('properties', function (Blueprint $table) {
            $table->id();
            $table->string('title');
            $table->string('slug')->unique();
            $table->string('location');
            $table->text('address');
            $table->enum('type', ['Hunian', 'Subsidi', 'Komersial', 'Kavling']);
            $table->bigInteger('price');
            $table->enum('status', ['Tersedia', 'Terpesan', 'Terjual'])->default('Tersedia');
            $table->integer('land_area');
            $table->integer('building_area');
            $table->integer('bedrooms')->default(2);
            $table->integer('bathrooms')->default(1);
            $table->string('certificate')->default('SHM');
            $table->string('year_built')->default('2026');
            $table->text('description');
            $table->json('facilities')->nullable();
            $table->string('main_image');
            $table->json('gallery_images')->nullable();
            $table->string('siteplan_image')->nullable();
            $table->text('maps_embed_url')->nullable();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('properties');
    }
};
