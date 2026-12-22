<?php

namespace App\Policies;

use App\Models\Report;
use App\Models\User;

class ReportPolicy
{
    /**
     * Administrators manage every report, agents only those routed to their service.
     */
    public function manage(User $user, Report $report): bool
    {
        return $user->isAdmin() || ($user->isAgent() && $user->service_id === $report->service_id);
    }
}
