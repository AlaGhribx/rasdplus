<?php

namespace Database\Seeders;

use App\Models\Report;
use App\Models\Service;
use App\Models\User;
use Illuminate\Database\Seeder;
use RuntimeException;

/**
 * Fills a dedicated database with a year of simulated activity. See tests/Performance/load-test.mjs.
 */
class LoadTestSeeder extends Seeder
{
    private const REPORTS = 5000;

    public function run(): void
    {
        $database = config('database.connections.'.config('database.default').'.database');

        if (! str_ends_with((string) $database, '_test')) {
            throw new RuntimeException("LoadTestSeeder only runs on a database whose name ends with _test, not on [{$database}].");
        }

        $services = Service::pluck('id')->all();
        $citizen = User::firstWhere('email', 'citizen@rasdplus.dz');
        $offset = (int) Report::max('id');

        foreach (array_chunk(range(1, self::REPORTS), 500) as $numbers) {
            Report::insert(array_map(function (int $number) use ($services, $citizen, $offset): array {
                $status = fake()->randomElement(['received', 'in_progress', 'resolved', 'resolved', 'rejected']);
                $createdAt = now()->subMinutes(random_int(60, 525_600));

                return [
                    'reference_code' => sprintf('RSD-LOAD-%05d', $offset + $number),
                    'title' => fake()->sentence(5),
                    'description' => fake()->paragraph(),
                    'latitude' => fake()->randomFloat(7, 33.33, 33.40),
                    'longitude' => fake()->randomFloat(7, 6.82, 6.91),
                    'status' => $status,
                    'priority' => fake()->randomElement(['low', 'medium', 'high']),
                    'user_id' => $citizen->id,
                    'service_id' => fake()->randomElement($services),
                    'resolved_at' => $status === 'resolved' ? $createdAt->copy()->addMinutes(random_int(60, 14_400))->min(now()) : null,
                    'created_at' => $createdAt,
                    'updated_at' => $createdAt,
                ];
            }, $numbers));
        }
    }
}
