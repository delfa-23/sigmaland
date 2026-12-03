<?php

namespace Database\Factories;

use App\Models\ResidentialBlock;
use App\Models\ResidentialLot;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<ResidentialLot>
 */
class ResidentialLotFactory extends Factory
{
    /**
     * Define the model's default state.
     *
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'residential_block_id' => ResidentialBlock::factory(),
            'lot_number' => fake()->unique()->numerify('##'),
            'status' => 'Tersedia',
            'price' => fake()->numberBetween(100_000_000, 900_000_000),
            'land_area' => fake()->numberBetween(60, 200),
            'building_area' => fake()->numberBetween(36, 150),
            'bedrooms' => fake()->numberBetween(1, 5),
            'bathrooms' => fake()->numberBetween(1, 3),
            'x_coordinate' => fake()->randomFloat(2, 0, 100),
            'y_coordinate' => fake()->randomFloat(2, 0, 100),
        ];
    }
}
