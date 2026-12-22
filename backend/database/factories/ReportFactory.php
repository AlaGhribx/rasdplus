<?php

namespace Database\Factories;

use App\Enums\ReportStatus;
use App\Models\Report;
use App\Models\Service;
use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<Report>
 */
class ReportFactory extends Factory
{
    /**
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'title' => fake()->sentence(4),
            'description' => fake()->paragraph(),
            'latitude' => fake()->randomFloat(7, 33.33, 33.40),
            'longitude' => fake()->randomFloat(7, 6.82, 6.91),
            'address' => fake()->streetAddress(),
            'user_id' => User::factory(),
            'service_id' => Service::factory(),
        ];
    }

    public function status(ReportStatus $status): static
    {
        return $this->state(fn (): array => [
            'status' => $status,
            'resolved_at' => $status === ReportStatus::Resolved ? now() : null,
        ]);
    }

    public function at(float $latitude, float $longitude): static
    {
        return $this->state(['latitude' => $latitude, 'longitude' => $longitude]);
    }
}
