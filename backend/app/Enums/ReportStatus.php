<?php

namespace App\Enums;

/**
 * Municipal workflow: received -> in_progress -> resolved, with rejection possible while a report is open.
 */
enum ReportStatus: string
{
    case Received = 'received';
    case InProgress = 'in_progress';
    case Resolved = 'resolved';
    case Rejected = 'rejected';

    /**
     * Statuses for which work is still expected; only these can absorb duplicates.
     *
     * @return list<self>
     */
    public static function open(): array
    {
        return [self::Received, self::InProgress];
    }

    public function isOpen(): bool
    {
        return in_array($this, self::open(), true);
    }

    /**
     * Statuses reachable from this one. Only an administrator can reopen a closed report.
     *
     * @return list<self>
     */
    public function transitionsFor(UserRole $role): array
    {
        return match ($this) {
            self::Received => [self::InProgress, self::Rejected],
            self::InProgress => [self::Resolved, self::Rejected],
            self::Resolved, self::Rejected => $role === UserRole::Admin ? [self::InProgress] : [],
        };
    }
}
