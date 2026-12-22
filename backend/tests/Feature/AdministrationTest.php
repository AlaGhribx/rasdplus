<?php

namespace Tests\Feature;

use App\Enums\ReportStatus;
use App\Models\Report;
use App\Models\Service;
use App\Models\User;
use App\Notifications\NewReportReceived;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class AdministrationTest extends TestCase
{
    use RefreshDatabase;

    public function test_only_administrators_manage_services_and_agents(): void
    {
        $service = Service::factory()->create();
        $this->actingAs(User::factory()->agent($service)->create());

        $this->postJson('/api/services', [])->assertForbidden();
        $this->deleteJson("/api/services/{$service->id}")->assertForbidden();
        $this->getJson('/api/agents')->assertForbidden();
        $this->postJson('/api/agents', [])->assertForbidden();
    }

    public function test_services_can_be_created_updated_and_deleted_while_unused(): void
    {
        $this->actingAs(User::factory()->admin()->create());
        $data = ['name_ar' => 'الحدائق', 'name_fr' => 'Espaces verts', 'name_en' => 'Parks', 'icon' => 'tree', 'color' => '#15803D'];

        $id = $this->postJson('/api/services', $data)->assertCreated()->json('data.id');
        $this->putJson("/api/services/{$id}", [...$data, 'name_en' => 'Gardens'])->assertOk()->assertJsonPath('data.name_en', 'Gardens');
        $this->deleteJson("/api/services/{$id}")->assertOk();
        $this->assertModelMissing((new Service)->forceFill(['id' => $id]));

        $used = Report::factory()->create()->service;
        $this->deleteJson("/api/services/{$used->id}")->assertConflict();
        $this->assertModelExists($used);
    }

    public function test_agents_can_be_created_moved_and_deleted(): void
    {
        [$first, $second] = Service::factory()->count(2)->create();
        $this->actingAs(User::factory()->admin()->create());
        $data = ['name' => 'Agent Test', 'email' => 'agent@example.com', 'password' => 'password', 'service_id' => $first->id];

        $id = $this->postJson('/api/agents', $data)->assertCreated()->assertJsonPath('data.role', 'agent')->json('data.id');
        $this->putJson("/api/agents/{$id}", ['name' => 'Agent Test', 'email' => 'agent@example.com', 'service_id' => $second->id])
            ->assertOk()->assertJsonPath('data.service.id', $second->id);
        $this->deleteJson("/api/agents/{$id}")->assertOk();
        $this->assertDatabaseMissing('users', ['id' => $id]);
    }

    public function test_citizens_and_administrators_are_not_reachable_through_the_agent_endpoints(): void
    {
        $admin = User::factory()->admin()->create();
        $citizen = User::factory()->create();
        $this->actingAs($admin);

        $this->deleteJson("/api/agents/{$citizen->id}")->assertNotFound();
        $this->deleteJson("/api/agents/{$admin->id}")->assertNotFound();
    }

    public function test_analytics_are_computed_and_limited_to_the_service_of_the_agent(): void
    {
        $this->travelTo('2026-12-01 12:00:00');
        $service = Service::factory()->create();
        Report::factory()->for($service)->status(ReportStatus::Resolved)->create(['created_at' => now()->subHours(10)]);
        Report::factory()->for($service)->status(ReportStatus::Resolved)->create(['created_at' => now()->subHours(20)]);
        Report::factory()->for($service)->create();
        Report::factory()->create();

        $this->getJson('/api/stats')->assertOk()->assertJsonPath('data.total', 4);
        $this->getJson('/api/analytics')->assertUnauthorized();
        $this->actingAs(User::factory()->create())->getJson('/api/analytics')->assertForbidden();
        $this->actingAs(User::factory()->admin()->create())->getJson('/api/analytics')
            ->assertJsonPath('data.total', 4)->assertJsonCount(2, 'data.by_service');
        $this->actingAs(User::factory()->agent($service)->create())->getJson('/api/analytics')
            ->assertJsonPath('data.total', 3)
            ->assertJsonPath('data.by_status.resolved', 2)
            ->assertJsonPath('data.resolution_rate', 66.7)
            ->assertJsonPath('data.average_resolution_hours', 15)
            ->assertJsonCount(1, 'data.by_service');
    }

    public function test_exports_are_scoped_localized_and_safe_to_open_in_a_spreadsheet(): void
    {
        $report = Report::factory()->create(['title' => '=HYPERLINK("http://evil")']);
        $hidden = Report::factory()->create();
        $agent = User::factory()->agent($report->service)->create();

        $csv = $this->actingAs($agent)->withHeader('Accept-Language', 'fr')
            ->get('/api/dashboard/reports/export')->assertOk()->streamedContent();

        $this->assertStringStartsWith("\u{FEFF}Référence", $csv);
        $this->assertStringContainsString("'=HYPERLINK", $csv);
        $this->assertStringNotContainsString($hidden->reference_code, $csv);
        $this->assertStringContainsString($report->service->name_fr, $this->get('/api/analytics/export')->streamedContent());
    }

    public function test_notifications_are_private_and_can_be_marked_as_read(): void
    {
        [$user, $other] = User::factory()->count(2)->create();
        $user->notify(new NewReportReceived(Report::factory()->create()));
        $id = $user->notifications()->sole()->id;

        $this->actingAs($other)->getJson('/api/notifications')->assertJsonPath('unread_count', 0);
        $this->postJson("/api/notifications/{$id}/read")->assertNotFound();
        $this->actingAs($user)->getJson('/api/notifications')->assertJsonPath('unread_count', 1)->assertJsonPath('data.0.kind', 'new_report');
        $this->postJson('/api/notifications/read-all')->assertOk();
        $this->getJson('/api/notifications')->assertJsonPath('unread_count', 0);
    }
}
