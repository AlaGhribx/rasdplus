<?php

namespace Tests\Feature;

use App\Enums\ReportStatus;
use App\Models\Report;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class ReportBrowsingTest extends TestCase
{
    use RefreshDatabase;

    public function test_public_list_can_be_filtered(): void
    {
        $match = Report::factory()->status(ReportStatus::InProgress)->create(['title' => 'Trou devant la poste']);
        Report::factory()->create(['title' => 'Trou au marché', 'service_id' => $match->service_id]);
        Report::factory()->status(ReportStatus::InProgress)->create(['title' => 'Trou ailleurs']);

        $this->getJson("/api/reports?status=in_progress&service_id={$match->service_id}&search=trou")
            ->assertOk()->assertJsonCount(1, 'data')->assertJsonPath('data.0.id', $match->id);
        $this->getJson('/api/reports?status=unknown')->assertUnprocessable();
    }

    public function test_contact_details_are_only_visible_to_the_staff_in_charge(): void
    {
        $author = User::factory()->create(['name' => 'Amina Bouzid', 'phone' => '0550000000']);
        $report = Report::factory()->for($author)->create();
        $url = "/api/reports/{$report->id}";

        $this->getJson($url)->assertJsonPath('data.user', ['name' => 'Amina B.'])->assertJsonPath('data.can_manage', false);
        $this->actingAs(User::factory()->agent()->create())->getJson($url)->assertJsonPath('data.user', ['name' => 'Amina B.']);
        $this->actingAs(User::factory()->agent($report->service)->create())->getJson($url)
            ->assertJsonPath('data.user.phone', '0550000000')->assertJsonPath('data.can_manage', true);
    }

    public function test_my_reports_only_lists_the_reports_of_the_citizen(): void
    {
        $mine = Report::factory()->create();
        Report::factory()->create();

        $this->actingAs($mine->user)->getJson('/api/my-reports')
            ->assertOk()->assertJsonCount(1, 'data')->assertJsonPath('data.0.id', $mine->id);
    }
}
