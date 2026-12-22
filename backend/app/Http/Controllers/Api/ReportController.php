<?php

namespace App\Http\Controllers\Api;

use App\Enums\ReportStatus;
use App\Http\Controllers\Controller;
use App\Http\Requests\ReportFilterRequest;
use App\Http\Requests\StoreReportRequest;
use App\Http\Requests\TriageReportRequest;
use App\Http\Requests\UpdateReportStatusRequest;
use App\Http\Resources\ReportResource;
use App\Models\Report;
use App\Models\User;
use App\Services\DuplicateDetector;
use App\Services\PhotoStore;
use App\Services\ReportWorkflow;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Support\Facades\DB;

class ReportController extends Controller
{
    public function __construct(private readonly ReportWorkflow $workflow, private readonly PhotoStore $photos) {}

    public function index(ReportFilterRequest $request): AnonymousResourceCollection
    {
        return ReportResource::collection(
            Report::query()
                ->filter($request->validated())
                ->forApi($request->user('sanctum'))
                ->latest()->latest('id')
                ->paginate($request->perPage())
        );
    }

    public function mine(ReportFilterRequest $request): AnonymousResourceCollection
    {
        return ReportResource::collection(
            Report::query()
                ->whereBelongsTo($request->user())
                ->filter($request->validated())
                ->forApi($request->user())
                ->latest()->latest('id')
                ->paginate($request->perPage())
        );
    }

    /**
     * Back-office list: agents only receive the reports of their own service.
     */
    public function manageable(ReportFilterRequest $request): AnonymousResourceCollection
    {
        return ReportResource::collection(
            Report::query()
                ->manageableBy($request->user())
                ->filter($request->validated())
                ->forApi($request->user())
                ->latest()->latest('id')
                ->paginate($request->perPage())
        );
    }

    public function show(Request $request, Report $report): ReportResource
    {
        return $this->detail($report, $request->user('sanctum'));
    }

    /**
     * Without `confirm_duplicate`, a similar open report nearby stops the submission with a 409 that carries it,
     * so the citizen can confirm it instead. With the flag, the new report is created and linked to it.
     */
    public function store(StoreReportRequest $request, DuplicateDetector $detector): JsonResponse
    {
        $match = $detector->find(
            $request->integer('service_id'),
            (float) $request->validated('latitude'),
            (float) $request->validated('longitude'),
        );

        if ($match && ! $request->boolean('confirm_duplicate')) {
            return response()->json([
                'message' => __('messages.duplicate_found'),
                'duplicate_warning' => true,
                'distance_m' => (int) round($match['distance_m']),
                'nearby_report' => $this->detail($match['report'], $request->user()),
            ], 409);
        }

        $imagePath = $this->photos->store($request->file('image'), 'reports');

        try {
            $report = $this->workflow->submit(
                $request->user(),
                $request->safe()->only(['title', 'description', 'service_id', 'latitude', 'longitude', 'address']),
                $imagePath,
                $match['report'] ?? null,
            );
        } catch (\Throwable $exception) {
            $this->photos->delete($imagePath);

            throw $exception;
        }

        return $this->detail($report, $request->user())->response()->setStatusCode(201);
    }

    /**
     * Confirm an existing report. Confirming twice has no further effect.
     */
    public function upvote(Request $request, Report $report): ReportResource
    {
        abort_if($report->user_id === $request->user()->id, 422, __('messages.cannot_upvote_own'));
        abort_unless($report->status->isOpen(), 422, __('messages.report_closed'));

        DB::transaction(function () use ($report, $request): void {
            Report::whereKey($report->id)->lockForUpdate()->first();
            $report->upvoters()->syncWithoutDetaching([$request->user()->id]);
            $report->upvotes_count = $report->upvoters()->count();
            $report->save();
        });

        return $this->detail($report, $request->user());
    }

    public function updateStatus(UpdateReportStatusRequest $request, Report $report): ReportResource
    {
        $imagePath = $request->hasFile('resolution_image')
            ? $this->photos->store($request->file('resolution_image'), 'resolutions')
            : null;

        $this->workflow->changeStatus(
            $report,
            $request->enum('status', ReportStatus::class),
            $request->user(),
            $request->validated('comment'),
            $imagePath,
        );

        return $this->detail($report, $request->user());
    }

    public function triage(TriageReportRequest $request, Report $report): ReportResource
    {
        $this->workflow->triage($report, $request->validated());

        return $this->detail($report, $request->user());
    }

    private function detail(Report $report, ?User $viewer): ReportResource
    {
        return new ReportResource(
            Report::query()
                ->forApi($viewer)
                ->with(['logs' => fn ($query) => $query->with('user')->oldest()->oldest('id')])
                ->findOrFail($report->id)
        );
    }
}
