<?php

namespace App\Services;

use App\Enums\ReportStatus;
use App\Enums\UserRole;
use App\Models\Report;
use App\Models\User;
use App\Notifications\NewReportReceived;
use App\Notifications\ReportStatusChanged;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Notification;

/**
 * Every write that moves a report through the municipal workflow, with its audit log and notifications.
 */
class ReportWorkflow
{
    /**
     * Create a report. The selected category is the municipal service, so storing it routes the report.
     *
     * @param  array<string, mixed>  $attributes
     */
    public function submit(User $citizen, array $attributes, string $imagePath, ?Report $duplicateOf): Report
    {
        $report = DB::transaction(function () use ($citizen, $attributes, $imagePath, $duplicateOf): Report {
            $report = new Report($attributes);
            $report->image_path = $imagePath;
            $report->user()->associate($citizen);
            // Always link to the head of the group so that a group stays one level deep.
            $report->duplicate_of_id = $duplicateOf?->duplicate_of_id ?? $duplicateOf?->id;
            $report->save();
            $report->logs()->create(['user_id' => $citizen->id, 'new_status' => ReportStatus::Received]);

            return $report;
        });

        $this->notifyService($report);

        return $report;
    }

    /**
     * Change the status and carry the change to the open duplicates of the report.
     */
    public function changeStatus(Report $report, ReportStatus $status, User $actor, ?string $comment, ?string $resolutionImagePath): void
    {
        $changed = DB::transaction(function () use ($report, $status, $actor, $comment, $resolutionImagePath): Collection {
            $group = $report->duplicates()
                ->whereIn('status', ReportStatus::open())
                ->where('status', '!=', $status)
                ->get()
                ->prepend($report);

            foreach ($group as $member) {
                $oldStatus = $member->status;
                $member->status = $status;
                $member->resolved_at = $status === ReportStatus::Resolved ? now() : null;

                // The agent who takes a report in charge becomes responsible for it.
                if ($status === ReportStatus::InProgress && $actor->role === UserRole::Agent) {
                    $member->assigned_agent_id ??= $actor->id;
                }

                $member->save();
                $member->logs()->create([
                    'user_id' => $actor->id,
                    'old_status' => $oldStatus,
                    'new_status' => $status,
                    'comment' => $comment,
                    'resolution_image_path' => $resolutionImagePath,
                ]);
            }

            return $group;
        });

        foreach ($changed as $member) {
            $followers = $member->upvoters()->get()->push($member->user)->filter()->unique('id')
                ->reject(fn (User $user): bool => $user->is($actor));

            Notification::send($followers, new ReportStatusChanged($member, $comment));
        }
    }

    /**
     * Correct the priority, the responsible agent or the service. A new service needs a new responsible agent.
     *
     * @param  array{priority?: string, service_id?: int, assigned_agent_id?: ?int}  $changes
     */
    public function triage(Report $report, array $changes): void
    {
        $report->forceFill($changes);
        $rerouted = $report->isDirty('service_id');

        if ($rerouted) {
            $report->assigned_agent_id = $changes['assigned_agent_id'] ?? null;
            $report->duplicate_of_id = null;
        }

        $report->save();

        if ($rerouted) {
            // Duplicates only make sense inside one service, so the former group is released.
            $report->duplicates()->update(['duplicate_of_id' => null]);
            $this->notifyService($report);
        }
    }

    private function notifyService(Report $report): void
    {
        $agents = User::query()
            ->where('role', UserRole::Agent)
            ->where('service_id', $report->service_id)
            ->get();

        Notification::send($agents, new NewReportReceived($report));
    }
}
