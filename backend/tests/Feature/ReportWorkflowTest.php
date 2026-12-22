<?php

namespace Tests\Feature;

use App\Enums\ReportStatus;
use App\Models\Report;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use PHPUnit\Framework\Attributes\DataProvider;
use Tests\TestCase;

class ReportWorkflowTest extends TestCase
{
    use RefreshDatabase;

    public function test_a_report_goes_from_reception_to_resolution_with_a_full_timeline(): void
    {
        Storage::fake('public');
        $report = Report::factory()->create();
        $agent = User::factory()->agent($report->service)->create();
        $this->actingAs($agent);

        $this->patchJson("/api/reports/{$report->id}/status", ['status' => 'in_progress', 'comment' => 'Équipe envoyée'])
            ->assertOk()->assertJsonPath('data.assigned_agent.id', $agent->id);
        // Multipart bodies are only parsed on POST, so clients send the method in `_method`.
        $this->post("/api/reports/{$report->id}/status", [
            '_method' => 'PATCH', 'status' => 'resolved', 'comment' => 'Réparé',
            'resolution_image' => UploadedFile::fake()->image('after.jpg'),
        ], ['Accept' => 'application/json'])
            ->assertOk()->assertJsonPath('data.status', 'resolved')
            ->assertJsonPath('data.logs.1.old_status', 'in_progress')
            ->assertJsonPath('data.logs.1.comment', 'Réparé');

        $report->refresh();
        $this->assertNotNull($report->resolved_at);
        Storage::disk('public')->assertExists($report->logs()->latest('id')->first()->resolution_image_path);
        $this->assertSame(['in_progress', 'resolved'], $report->user->notifications()->get()->pluck('data.status')->sort()->values()->all());
    }

    /**
     * @return array<string, array{ReportStatus, string}>
     */
    public static function forbiddenTransitions(): array
    {
        return [
            'skipping the work' => [ReportStatus::Received, 'resolved'],
            'back to received' => [ReportStatus::InProgress, 'received'],
            'reopening' => [ReportStatus::Resolved, 'in_progress'],
        ];
    }

    #[DataProvider('forbiddenTransitions')]
    public function test_an_agent_cannot_leave_the_workflow(ReportStatus $from, string $to): void
    {
        $report = Report::factory()->status($from)->create();

        $this->actingAs(User::factory()->agent($report->service)->create())
            ->patchJson("/api/reports/{$report->id}/status", ['status' => $to])
            ->assertUnprocessable()->assertOnlyJsonValidationErrors(['status']);
    }

    public function test_an_administrator_can_reopen_a_report(): void
    {
        $report = Report::factory()->status(ReportStatus::Resolved)->create();

        $this->actingAs(User::factory()->admin()->create())
            ->patchJson("/api/reports/{$report->id}/status", ['status' => 'in_progress'])
            ->assertOk()->assertJsonPath('data.resolved_at', null);
    }

    public function test_a_rejection_must_be_explained(): void
    {
        $report = Report::factory()->create();
        $this->actingAs(User::factory()->agent($report->service)->create());

        $this->patchJson("/api/reports/{$report->id}/status", ['status' => 'rejected'])
            ->assertOnlyJsonValidationErrors(['comment']);
        $this->patchJson("/api/reports/{$report->id}/status", ['status' => 'rejected', 'comment' => 'Hors compétence'])
            ->assertOk()->assertJsonPath('data.status', 'rejected');
    }

    public function test_only_the_staff_in_charge_can_change_a_report(): void
    {
        $report = Report::factory()->create();

        foreach ([$report->user, User::factory()->agent()->create()] as $outsider) {
            $this->actingAs($outsider);
            $this->patchJson("/api/reports/{$report->id}/status", ['status' => 'in_progress'])->assertForbidden();
            $this->patchJson("/api/reports/{$report->id}/triage", ['priority' => 'high'])->assertForbidden();
        }

        $this->assertSame(ReportStatus::Received, $report->refresh()->status);
    }

    public function test_resolving_a_report_resolves_its_open_duplicates_and_informs_everyone(): void
    {
        $head = Report::factory()->status(ReportStatus::InProgress)->create();
        $duplicate = Report::factory()->create(['service_id' => $head->service_id, 'duplicate_of_id' => $head->id]);
        $supporter = User::factory()->create();
        $head->upvoters()->attach($supporter);

        $this->actingAs(User::factory()->agent($head->service)->create())
            ->patchJson("/api/reports/{$head->id}/status", ['status' => 'resolved'])->assertOk();

        $this->assertSame(ReportStatus::Resolved, $duplicate->refresh()->status);
        foreach ([$head->user, $duplicate->user, $supporter] as $follower) {
            $this->assertSame(1, $follower->unreadNotifications()->count());
        }
    }

    public function test_rerouting_moves_the_report_to_the_agents_of_the_new_service(): void
    {
        $report = Report::factory()->create();
        $agent = User::factory()->agent($report->service)->create();
        $newAgent = User::factory()->agent()->create();

        $this->actingAs($agent)
            ->patchJson("/api/reports/{$report->id}/triage", ['service_id' => $newAgent->service_id])
            ->assertOk()->assertJsonPath('data.can_manage', false);

        $this->assertSame(1, $newAgent->unreadNotifications()->count());
        $this->actingAs($newAgent)->getJson('/api/dashboard/reports')->assertJsonCount(1, 'data');
    }

    public function test_the_responsible_agent_must_belong_to_the_service(): void
    {
        $report = Report::factory()->create();
        $colleague = User::factory()->agent($report->service)->create();
        $this->actingAs(User::factory()->admin()->create());

        $this->patchJson("/api/reports/{$report->id}/triage", ['assigned_agent_id' => User::factory()->agent()->create()->id])
            ->assertOnlyJsonValidationErrors(['assigned_agent_id']);
        $this->patchJson("/api/reports/{$report->id}/triage", ['assigned_agent_id' => $colleague->id, 'priority' => 'high'])
            ->assertOk()->assertJsonPath('data.assigned_agent.id', $colleague->id)->assertJsonPath('data.priority', 'high');
    }
}
