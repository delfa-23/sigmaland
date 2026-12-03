<?php

namespace Database\Factories;

use App\Models\Property;
use App\Models\ResidentialBlock;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<ResidentialBlock>
 */
class ResidentialBlockFactory extends Factory
{
    /**
     * Define the model's default state.
     *
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'property_id' => Property::factory(),
            'name' => fake()->unique()->bothify('Blok ??'),
        ];
    }
}
