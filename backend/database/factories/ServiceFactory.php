<?php

namespace Database\Factories;

use App\Models\Service;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<Service>
 */
class ServiceFactory extends Factory
{
    /**
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        $name = fake()->unique()->words(2, true);

        return [
            'name_ar' => $name.' ar',
            'name_fr' => $name.' fr',
            'name_en' => $name.' en',
            'icon' => 'wrench',
            'color' => '#0F766E',
        ];
    }
}
