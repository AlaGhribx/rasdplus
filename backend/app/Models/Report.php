<?php

namespace App\Models;

use App\Enums\ReportPriority;
use App\Enums\ReportStatus;
use Database\Factories\ReportFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Support\Str;

#[Fillable(['title', 'description', 'latitude', 'longitude', 'address', 'service_id'])]
class Report extends Model
{
    /** @use HasFactory<ReportFactory> */
    use HasFactory;

    /**
     * @var array<string, mixed>
     */
    protected $attributes = [
        'status' => 'received',
        'priority' => 'medium',
        'upvotes_count' => 0,
    ];

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'latitude' => 'float',
            'longitude' => 'float',
            'status' => ReportStatus::class,
            'priority' => ReportPriority::class,
            'resolved_at' => 'datetime',
        ];
    }

    /**
     * Derive the public reference from the primary key, so concurrent submissions can never collide.
     */
    protected static function booted(): void
    {
        static::creating(function (Report $report): void {
            $report->reference_code ??= 'TMP-'.Str::uuid();
        });

        static::created(function (Report $report): void {
            if (str_starts_with($report->reference_code, 'TMP-')) {
                $report->reference_code = sprintf('RSD-%d-%04d', $report->created_at->year, $report->id);
                $report->saveQuietly();
            }
        });
    }

    /** @return BelongsTo<User, $this> */
    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    /** @return BelongsTo<Service, $this> */
    public function service(): BelongsTo
    {
        return $this->belongsTo(Service::class);
    }

    /** @return BelongsTo<User, $this> */
    public function assignedAgent(): BelongsTo
    {
        return $this->belongsTo(User::class, 'assigned_agent_id');
    }

    /** @return BelongsTo<Report, $this> */
    public function duplicateOf(): BelongsTo
    {
        return $this->belongsTo(self::class, 'duplicate_of_id');
    }

    /** @return HasMany<Report, $this> */
    public function duplicates(): HasMany
    {
        return $this->hasMany(self::class, 'duplicate_of_id');
    }

    /** @return HasMany<ReportLog, $this> */
    public function logs(): HasMany
    {
        return $this->hasMany(ReportLog::class);
    }

    /** @return BelongsToMany<User, $this> */
    public function upvoters(): BelongsToMany
    {
        return $this->belongsToMany(User::class, 'report_upvotes')->withTimestamps();
    }

    /**
     * Agents only ever work on the reports routed to their own service; administrators see everything.
     *
     * @param  Builder<Report>  $query
     */
    public function scopeManageableBy(Builder $query, User $user): void
    {
        if (! $user->isAdmin()) {
            $query->where('service_id', $user->isAgent() ? $user->service_id : null);
        }
    }

    /**
     * @param  Builder<Report>  $query
     * @param  array{status?: ?string, service_id?: ?int, priority?: ?string, search?: ?string}  $filters
     */
    public function scopeFilter(Builder $query, array $filters): void
    {
        $query
            ->when($filters['status'] ?? null, fn (Builder $q, string $status) => $q->where('status', $status))
            ->when($filters['service_id'] ?? null, fn (Builder $q, int|string $id) => $q->where('service_id', $id))
            ->when($filters['priority'] ?? null, fn (Builder $q, string $priority) => $q->where('priority', $priority))
            ->when($filters['search'] ?? null, function (Builder $q, string $search): void {
                $term = '%'.addcslashes($search, '%_\\').'%';
                $q->where(fn (Builder $inner) => $inner
                    ->whereLike('title', $term)
                    ->orWhereLike('reference_code', $term)
                    ->orWhereLike('description', $term)
                    ->orWhereLike('address', $term));
            });
    }

    /**
     * Load what every report payload needs, including whether the viewer already confirmed it.
     *
     * @param  Builder<Report>  $query
     */
    public function scopeForApi(Builder $query, ?User $viewer): void
    {
        $query->with(['user', 'service', 'assignedAgent', 'duplicateOf:id,reference_code'])->withCount('duplicates');

        if ($viewer) {
            $query->withExists(['upvoters as has_upvoted' => fn (Builder $q) => $q->whereKey($viewer->id)]);
        }
    }
}
