<?php

namespace App\Notifications;

use App\Models\Report;
use Illuminate\Notifications\Notification;

/**
 * Tells the author and the citizens who confirmed a report that its status changed.
 */
class ReportStatusChanged extends Notification
{
    public function __construct(private readonly Report $report, private readonly ?string $comment) {}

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
            'kind' => 'status_changed',
            'report_id' => $this->report->id,
            'reference_code' => $this->report->reference_code,
            'title' => $this->report->title,
            'status' => $this->report->status->value,
            'comment' => $this->comment,
        ];
    }
}
