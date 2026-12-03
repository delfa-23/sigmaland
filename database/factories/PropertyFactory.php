<?php

namespace Database\Factories;

use App\Models\Property;
use Illuminate\Database\Eloquent\Factories\Factory;
use Illuminate\Support\Str;

/**
 * @extends Factory<Property>
 */
class PropertyFactory extends Factory
{
    /**
     * Define the model's default state.
     *
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        $title = fake()->unique()->words(3, true);

        return [
            'title' => $title,
            'slug' => Str::slug($title),
            'location' => fake()->city(),
            'address' => fake()->address(),
            'type' => 'Subsidi',
            'price' => fake()->numberBetween(100_000_000, 900_000_000),
            'status' => 'Tersedia',
            'land_area' => 60,
            'building_area' => 36,
            'bedrooms' => 2,
            'bathrooms' => 1,
            'certificate' => 'SHM',
            'year_built' => '2026',
            'description' => fake()->paragraph(),
            'facilities' => [],
            'main_image' => 'https://example.com/property.jpg',
            'gallery_images' => [],
            'siteplan_image' => null,
            'maps_embed_url' => null,
        ];
    }
}
