<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\ReportFilterRequest;
use App\Models\Report;
use App\Services\ReportStatistics;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\StreamedResponse;

class AnalyticsController extends Controller
{
    public function __construct(private readonly ReportStatistics $statistics) {}

    /**
     * Counters shown to everyone on the home page.
     */
    public function publicCounters(): JsonResponse
    {
        return response()->json(['data' => $this->statistics->counters()]);
    }

    public function index(Request $request): JsonResponse
    {
        return response()->json(['data' => $this->statistics->dashboard($request->user())]);
    }

    /**
     * Statistics per service as CSV.
     */
    public function exportStatistics(Request $request): StreamedResponse
    {
        $name = 'name_'.app()->getLocale();
        $columns = ['total', 'received', 'in_progress', 'resolved', 'rejected', 'resolution_rate', 'average_resolution_hours'];
        $rows = array_map(
            fn (array $row): array => [$row[$name], ...array_map(fn (string $column) => $row[$column], $columns)],
            $this->statistics->dashboard($request->user())['by_service'],
        );

        return $this->csv('statistics', ['service', ...$columns], $rows);
    }

    /**
     * The reports matching the current dashboard filters as CSV, without citizen contact details.
     */
    public function exportReports(ReportFilterRequest $request): StreamedResponse
    {
        $name = 'name_'.app()->getLocale();
        $columns = [
            'reference_code', 'title', 'service', 'status', 'priority', 'address', 'latitude', 'longitude',
            'upvotes', 'responsible_agent', 'duplicate_of', 'created_at', 'resolved_at',
        ];
        $reports = Report::query()
            ->manageableBy($request->user())
            ->filter($request->validated())
            ->with(['service', 'assignedAgent', 'duplicateOf:id,reference_code'])
            ->lazyById(500);

        $rows = (function () use ($reports, $name): \Generator {
            foreach ($reports as $report) {
                yield [
                    $report->reference_code, $report->title, $report->service->{$name},
                    __('messages.status.'.$report->status->value), __('messages.priority.'.$report->priority->value),
                    $report->address, $report->latitude, $report->longitude, $report->upvotes_count,
                    $report->assignedAgent?->name, $report->duplicateOf?->reference_code,
                    $report->created_at->toDateTimeString(), $report->resolved_at?->toDateTimeString(),
                ];
            }
        })();

        return $this->csv('reports', $columns, $rows);
    }

    /**
     * @param  list<string>  $columns
     * @param  iterable<list<mixed>>  $rows
     */
    private function csv(string $name, array $columns, iterable $rows): StreamedResponse
    {
        $headings = array_map(fn (string $column): string => __('messages.columns.'.$column), $columns);

        return response()->streamDownload(function () use ($headings, $rows): void {
            $output = fopen('php://output', 'w');
            // The byte order mark makes Excel read Arabic correctly.
            fwrite($output, "\u{FEFF}");
            fputcsv($output, $headings, escape: '');

            foreach ($rows as $row) {
                fputcsv($output, array_map($this->neutralizeFormula(...), $row), escape: '');
            }

            fclose($output);
        }, 'rasdplus-'.$name.'-'.today()->toDateString().'.csv', ['Content-Type' => 'text/csv; charset=UTF-8']);
    }

    /**
     * Citizen text starting with these characters would be executed as a formula by spreadsheet software.
     */
    private function neutralizeFormula(mixed $value): mixed
    {
        return is_string($value) && preg_match('/^[=+\-@\t\r]/', $value) ? "'".$value : $value;
    }
}
