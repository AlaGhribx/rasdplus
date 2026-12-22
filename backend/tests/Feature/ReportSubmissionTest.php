<?php

namespace Tests\Feature;

use App\Enums\ReportStatus;
use App\Models\Report;
use App\Models\Service;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use PHPUnit\Framework\Attributes\DataProvider;
use Tests\TestCase;

class ReportSubmissionTest extends TestCase
{
    use RefreshDatabase;

    private const LAT = 33.3683;

    private const LNG = 6.8674;

    protected function setUp(): void
    {
        parent::setUp();
        Storage::fake('public');
    }

    /**
     * @param  array<string, mixed>  $overrides
     * @return array<string, mixed>
     */
    private function payload(Service $service, array $overrides = []): array
    {
        return [
            'title' => 'مصباح معطل', 'description' => 'الشارع مظلم', 'service_id' => $service->id,
            'latitude' => self::LAT, 'longitude' => self::LNG,
            'image' => UploadedFile::fake()->image('photo.png', 3000, 2000), ...$overrides,
        ];
    }

    public function test_a_report_is_stored_compressed_and_routed_to_the_agents_of_its_service(): void
    {
        $service = Service::factory()->create();
        $agent = User::factory()->agent($service)->create();
        $otherAgent = User::factory()->agent()->create();

        $response = $this->actingAs(User::factory()->create())->post('/api/reports', $this->payload($service), ['Accept' => 'application/json'])
            ->assertCreated()
            ->assertJsonPath('data.status', 'received')
            ->assertJsonPath('data.service.id', $service->id)
            ->assertJsonCount(1, 'data.logs');

        $report = Report::sole();
        $this->assertSame(sprintf('RSD-%d-%04d', now()->year, $report->id), $response->json('data.reference_code'));

        $stored = getimagesizefromstring(Storage::disk('public')->get($report->image_path));
        $this->assertSame([1600, 'image/jpeg'], [$stored[0], $stored['mime']]);

        $this->assertSame($report->id, $agent->notifications()->sole()->data['report_id']);
        $this->assertSame(0, $otherAgent->notifications()->count());
        $this->actingAs($agent)->getJson('/api/dashboard/reports')->assertJsonCount(1, 'data');
        $this->actingAs($otherAgent)->getJson('/api/dashboard/reports')->assertJsonCount(0, 'data');
    }

    public function test_a_similar_report_nearby_stops_the_submission_until_confirmed(): void
    {
        $original = Report::factory()->at(self::LAT, self::LNG)->create();
        $citizen = User::factory()->create();
        // 0.00027 degrees of latitude is about 30 meters.
        $payload = $this->payload($original->service, ['latitude' => self::LAT + 0.00027]);

        $this->actingAs($citizen)->post('/api/reports', $payload, ['Accept' => 'application/json'])
            ->assertConflict()
            ->assertJsonPath('duplicate_warning', true)
            ->assertJsonPath('distance_m', 30)
            ->assertJsonPath('nearby_report.id', $original->id);
        $this->assertSame(1, Report::count());

        $this->post('/api/reports', [...$payload, 'confirm_duplicate' => '1'], ['Accept' => 'application/json'])
            ->assertCreated()->assertJsonPath('data.duplicate_of.id', $original->id);
        $this->getJson("/api/reports/{$original->id}")->assertJsonPath('data.duplicates_count', 1);
    }

    /**
     * @return array<string, array{float, bool, ReportStatus}>
     */
    public static function unrelatedReports(): array
    {
        return [
            'farther than 40 m' => [0.00040, true, ReportStatus::Received],
            'other service' => [0.0, false, ReportStatus::Received],
            'already resolved' => [0.0, true, ReportStatus::Resolved],
        ];
    }

    #[DataProvider('unrelatedReports')]
    public function test_unrelated_reports_are_not_duplicates(float $offset, bool $sameService, ReportStatus $status): void
    {
        $existing = Report::factory()->at(self::LAT, self::LNG)->status($status)->create();
        $service = $sameService ? $existing->service : Service::factory()->create();

        $this->actingAs(User::factory()->create())
            ->post('/api/reports', $this->payload($service, ['latitude' => self::LAT + $offset]), ['Accept' => 'application/json'])
            ->assertCreated()->assertJsonPath('data.duplicate_of', null);
    }

    public function test_a_duplicate_of_a_duplicate_is_linked_to_the_head_of_the_group(): void
    {
        $head = Report::factory()->at(self::LAT, self::LNG)->create();
        Report::factory()->at(self::LAT + 0.0003, self::LNG)->create(['service_id' => $head->service_id, 'duplicate_of_id' => $head->id]);

        $this->actingAs(User::factory()->create())
            ->post('/api/reports', $this->payload($head->service, ['latitude' => self::LAT + 0.0006, 'confirm_duplicate' => '1']), ['Accept' => 'application/json'])
            ->assertCreated()->assertJsonPath('data.duplicate_of.id', $head->id);
    }

    public function test_a_photo_a_position_and_an_account_are_required(): void
    {
        $service = Service::factory()->create();

        $this->postJson('/api/reports', [])->assertUnauthorized();
        $this->actingAs(User::factory()->create())
            ->postJson('/api/reports', ['title' => 'x', 'description' => 'y', 'service_id' => $service->id])
            ->assertUnprocessable()->assertOnlyJsonValidationErrors(['image', 'latitude', 'longitude']);
        $this->post('/api/reports', $this->payload($service, ['image' => UploadedFile::fake()->create('x.php', 5, 'text/x-php')]), ['Accept' => 'application/json'])
            ->assertUnprocessable()->assertOnlyJsonValidationErrors(['image']);
    }

    public function test_a_citizen_confirms_a_report_once(): void
    {
        $report = Report::factory()->create();
        $this->actingAs(User::factory()->create());

        $this->postJson("/api/reports/{$report->id}/upvote")->assertOk()->assertJsonPath('data.upvotes_count', 1);
        $this->postJson("/api/reports/{$report->id}/upvote")->assertOk()
            ->assertJsonPath('data.upvotes_count', 1)->assertJsonPath('data.has_upvoted', true);
    }

    public function test_own_and_closed_reports_cannot_be_confirmed(): void
    {
        $own = Report::factory()->create();
        $closed = Report::factory()->status(ReportStatus::Resolved)->create();
        $this->actingAs($own->user);

        $this->postJson("/api/reports/{$own->id}/upvote")->assertUnprocessable();
        $this->postJson("/api/reports/{$closed->id}/upvote")->assertUnprocessable();
    }
}
