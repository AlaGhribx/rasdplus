<?php

namespace App\Notifications;

use App\Models\Report;
use Illuminate\Notifications\Notification;

/**
 * Tells the agents of a service that a report was routed to them.
 */
class NewReportReceived extends Notification
{
    public function __construct(private readonly Report $report) {}

    /**
     * @return list<string>
     */
    public function via(object $notifiable): array
    {
        return ['database'];
    }

    /**
     * Only raw values are stored: each client renders them in the language of its user.
     *
     * @return array<string, mixed>
     */
    public function toArray(object $notifiable): array
    {
        return [
            'kind' => 'new_report',
            'report_id' => $this->report->id,
            'reference_code' => $this->report->reference_code,
            'title' => $this->report->title,
            'status' => $this->report->status->value,
        ];
    }
}
