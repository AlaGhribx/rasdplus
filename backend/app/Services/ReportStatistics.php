<?php

namespace App\Services;

use App\Enums\ReportPriority;
use App\Enums\ReportStatus;
use App\Models\Report;
use App\Models\Service;
use App\Models\User;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Support\Carbon;

/**
 * Aggregated figures for the public counters and the back-office dashboard.
 */
class ReportStatistics
{
    private const TREND_DAYS = 30;

    /**
     * @return array{total: int, by_status: array<string, int>}
     */
    public function counters(?User $staff = null): array
    {
        $counts = $this->scope($staff)->toBase()
            ->selectRaw('status, count(*) as total')->groupBy('status')->pluck('total', 'status');

        $byStatus = [];
        foreach (ReportStatus::cases() as $status) {
            $byStatus[$status->value] = (int) ($counts[$status->value] ?? 0);
        }

        return ['total' => array_sum($byStatus), 'by_status' => $byStatus];
    }

    /**
     * Resolution rate = resolved / all reports. Resolution time = from submission to resolution.
     *
     * @return array<string, mixed>
     */
    public function dashboard(User $staff): array
    {
        $counters = $this->counters($staff);

        return [
            ...$counters,
            'by_priority' => $this->byPriority($staff),
            'by_service' => $this->byService($staff),
            'resolution_rate' => $this->rate($counters['by_status']['resolved'], $counters['total']),
            'average_resolution_hours' => $this->averageHours(
                $this->scope($staff)->whereNotNull('resolved_at')->toBase()->get(['created_at', 'resolved_at'])
            ),
            'trend' => $this->trend($staff),
        ];
    }

    /**
     * @return array<string, int>
     */
    private function byPriority(User $staff): array
    {
        $counts = $this->scope($staff)->toBase()
            ->selectRaw('priority, count(*) as total')->groupBy('priority')->pluck('total', 'priority');

        $byPriority = [];
        foreach (ReportPriority::cases() as $priority) {
            $byPriority[$priority->value] = (int) ($counts[$priority->value] ?? 0);
        }

        return $byPriority;
    }

    /**
     * @return list<array<string, mixed>>
     */
    private function byService(User $staff): array
    {
        $rows = $this->scope($staff)->toBase()
            ->selectRaw('service_id, status, count(*) as total')->groupBy('service_id', 'status')->get()->groupBy('service_id');
        $resolved = $this->scope($staff)->whereNotNull('resolved_at')->toBase()
            ->get(['service_id', 'created_at', 'resolved_at'])->groupBy('service_id');

        return Service::query()
            ->when(! $staff->isAdmin(), fn (Builder $query) => $query->whereKey($staff->service_id))
            ->orderBy('id')->get()
            ->map(function (Service $service) use ($rows, $resolved): array {
                $byStatus = ($rows[$service->id] ?? collect())->pluck('total', 'status')->map(fn ($count): int => (int) $count);

                return [
                    'service_id' => $service->id,
                    'name_ar' => $service->name_ar,
                    'name_fr' => $service->name_fr,
                    'name_en' => $service->name_en,
                    'color' => $service->color,
                    'total' => $byStatus->sum(),
                    'received' => $byStatus['received'] ?? 0,
                    'in_progress' => $byStatus['in_progress'] ?? 0,
                    'resolved' => $byStatus['resolved'] ?? 0,
                    'rejected' => $byStatus['rejected'] ?? 0,
                    'resolution_rate' => $this->rate($byStatus['resolved'] ?? 0, $byStatus->sum()),
                    'average_resolution_hours' => $this->averageHours($resolved[$service->id] ?? []),
                ];
            })->all();
    }

    /**
     * Reports submitted and resolved per day, with empty days included.
     *
     * @return list<array{date: string, created: int, resolved: int}>
     */
    private function trend(User $staff): array
    {
        $since = today()->subDays(self::TREND_DAYS - 1);
        $perDay = fn (string $column) => $this->scope($staff)->where($column, '>=', $since)->toBase()
            ->selectRaw("date({$column}) as day, count(*) as total")->groupBy('day')->pluck('total', 'day');
        $created = $perDay('created_at');
        $resolved = $perDay('resolved_at');

        $trend = [];
        for ($day = $since->copy(); $day->lte(today()); $day->addDay()) {
            $key = $day->toDateString();
            $trend[] = ['date' => $key, 'created' => (int) ($created[$key] ?? 0), 'resolved' => (int) ($resolved[$key] ?? 0)];
        }

        return $trend;
    }

    /**
     * @return Builder<Report>
     */
    private function scope(?User $staff): Builder
    {
        return Report::query()->when($staff, fn (Builder $query, User $user) => $query->manageableBy($user));
    }

    private function rate(int $part, int $total): float
    {
        return $total > 0 ? round($part * 100 / $total, 1) : 0.0;
    }

    /**
     * Averaged in PHP rather than SQL so the figure is identical on MySQL and on the SQLite test database.
     *
     * @param  iterable<object{created_at: string, resolved_at: string}>  $rows
     */
    private function averageHours(iterable $rows): ?float
    {
        $hours = [];
        foreach ($rows as $row) {
            $hours[] = Carbon::parse($row->created_at)->diffInMinutes(Carbon::parse($row->resolved_at)) / 60;
        }

        return $hours ? round(array_sum($hours) / count($hours), 1) : null;
    }
}
