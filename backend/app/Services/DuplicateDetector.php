<?php

namespace App\Services;

use App\Enums\ReportStatus;
use App\Models\Report;

/**
 * Groups reports describing the same incident: same service, still open, within a short distance.
 */
class DuplicateDetector
{
    private const EARTH_RADIUS_M = 6_371_000;

    /**
     * Great-circle distance between two points, in meters.
     */
    public static function haversine(float $lat1, float $lng1, float $lat2, float $lng2): float
    {
        $dLat = deg2rad($lat2 - $lat1);
        $dLng = deg2rad($lng2 - $lng1);
        $a = sin($dLat / 2) ** 2 + cos(deg2rad($lat1)) * cos(deg2rad($lat2)) * sin($dLng / 2) ** 2;

        return 2 * self::EARTH_RADIUS_M * asin(min(1.0, sqrt($a)));
    }

    /**
     * Pick the closest candidate within the radius. Kept free of database access so it can be evaluated on labeled data.
     *
     * @template TCandidate of object{latitude: float, longitude: float}
     *
     * @param  iterable<TCandidate>  $candidates
     * @return array{candidate: TCandidate, distance_m: float}|null
     */
    public static function nearest(iterable $candidates, float $latitude, float $longitude, float $radius): ?array
    {
        $best = null;

        foreach ($candidates as $candidate) {
            $distance = self::haversine($latitude, $longitude, $candidate->latitude, $candidate->longitude);

            if ($distance <= $radius && ($best === null || $distance < $best['distance_m'])) {
                $best = ['candidate' => $candidate, 'distance_m' => $distance];
            }
        }

        return $best;
    }

    /**
     * Find the nearest open report of the same service.
     *
     * @return array{report: Report, distance_m: float}|null
     */
    public function find(int $serviceId, float $latitude, float $longitude): ?array
    {
        $radius = (float) config('rasdplus.duplicate_radius_m');

        // An indexed bounding box first; the exact distance is only computed for the few reports inside it.
        $latDelta = rad2deg($radius / self::EARTH_RADIUS_M) * 1.01;
        $lngDelta = $latDelta / max(cos(deg2rad($latitude)), 0.01);

        $candidates = Report::query()
            ->where('service_id', $serviceId)
            ->whereIn('status', ReportStatus::open())
            ->whereBetween('latitude', [$latitude - $latDelta, $latitude + $latDelta])
            ->whereBetween('longitude', [$longitude - $lngDelta, $longitude + $lngDelta])
            ->get();

        $match = self::nearest($candidates, $latitude, $longitude, $radius);

        return $match ? ['report' => $match['candidate'], 'distance_m' => $match['distance_m']] : null;
    }
}
