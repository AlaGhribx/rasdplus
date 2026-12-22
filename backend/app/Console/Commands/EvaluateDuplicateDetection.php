<?php

namespace App\Console\Commands;

use App\Services\DuplicateDetector;
use Illuminate\Console\Attributes\Description;
use Illuminate\Console\Attributes\Signature;
use Illuminate\Console\Command;

/**
 * Measures duplicate grouping on a simulated labeled set. Nothing is read from or written to the database.
 *
 * Incidents are spread over a dense town centre. Each report is placed at its incident plus a GPS error and is
 * labeled with it, so a report is a true duplicate exactly when its incident was already reported.
 */
#[Signature('rasd:evaluate-duplicates {--incidents=400 : Distinct incidents} {--gps-error=10 : Standard deviation of the GPS error, in meters} {--side=2500 : Side of the simulated square area, in meters} {--seed=2026 : Random seed}')]
#[Description('Measure the accuracy of duplicate grouping on a simulated labeled set')]
class EvaluateDuplicateDetection extends Command
{
    private const METERS_PER_DEGREE = 111_195;

    private const SERVICES = 4;

    public function handle(): int
    {
        mt_srand((int) $this->option('seed'));
        $reports = $this->labeledReports();
        $duplicates = count($reports) - count(array_unique(array_column($reports, 'incident')));

        $this->line(sprintf('%d reports, %d true duplicates, GPS error %s m', count($reports), $duplicates, $this->option('gps-error')));

        $configured = (int) config('rasdplus.duplicate_radius_m');
        $radii = array_unique([10, 20, 30, 40, 50, 60, 80, $configured]);
        sort($radii);
        $rows = array_map(fn (int $radius): array => $this->evaluate($reports, $radius, $radius === $configured), $radii);

        $this->table(['Radius (m)', 'Precision %', 'Recall %', 'F1 %', 'Accuracy %'], $rows);

        return self::SUCCESS;
    }

    /**
     * @return list<object{latitude: float, longitude: float, service: int, incident: int}>
     */
    private function labeledReports(): array
    {
        $reports = [];
        $side = (float) $this->option('side');

        for ($incident = 0; $incident < (int) $this->option('incidents'); $incident++) {
            $north = $this->uniform() * $side;
            $east = $this->uniform() * $side;
            $service = mt_rand(1, self::SERVICES);

            // Half of the incidents are reported once, the others two to four times.
            for ($copy = mt_rand(0, 1) ? mt_rand(2, 4) : 1; $copy > 0; $copy--) {
                $reports[] = (object) [
                    'latitude' => 33.3683 + ($north + $this->gpsError()) / self::METERS_PER_DEGREE,
                    'longitude' => 6.8674 + ($east + $this->gpsError()) / (self::METERS_PER_DEGREE * cos(deg2rad(33.3683))),
                    'service' => $service,
                    'incident' => $incident,
                ];
            }
        }

        // Citizens do not report in the order of the incidents.
        for ($i = count($reports) - 1; $i > 0; $i--) {
            $j = mt_rand(0, $i);
            [$reports[$i], $reports[$j]] = [$reports[$j], $reports[$i]];
        }

        return $reports;
    }

    /**
     * Replay the submissions in order. A match counts as correct only when it is the same incident.
     *
     * @param  list<object{latitude: float, longitude: float, service: int, incident: int}>  $reports
     * @return list<string>
     */
    private function evaluate(array $reports, int $radius, bool $isConfigured): array
    {
        $previous = array_fill(1, self::SERVICES, []);
        $seen = [];
        $correct = $wrong = $missed = $trueNegatives = 0;

        foreach ($reports as $report) {
            $match = DuplicateDetector::nearest($previous[$report->service], $report->latitude, $report->longitude, $radius);
            $isDuplicate = isset($seen[$report->incident]);

            if ($match) {
                $match['candidate']->incident === $report->incident ? $correct++ : $wrong++;
            } elseif ($isDuplicate) {
                $missed++;
            } else {
                $trueNegatives++;
            }

            $previous[$report->service][] = $report;
            $seen[$report->incident] = true;
        }

        $duplicates = count($reports) - count($seen);
        $precision = $correct / max(1, $correct + $wrong);
        $recall = $correct / max(1, $duplicates);
        $f1 = $precision + $recall > 0 ? 2 * $precision * $recall / ($precision + $recall) : 0;

        return [
            $radius.($isConfigured ? ' (configured)' : ''),
            ...array_map(fn (float $value): string => number_format($value * 100, 1), [$precision, $recall, $f1, ($correct + $trueNegatives) / count($reports)]),
        ];
    }

    /**
     * Normally distributed error (Box-Muller).
     */
    private function gpsError(): float
    {
        return (float) $this->option('gps-error') * sqrt(-2 * log(1 - $this->uniform())) * cos(2 * M_PI * $this->uniform());
    }

    private function uniform(): float
    {
        return mt_rand() / (mt_getrandmax() + 1);
    }
}
