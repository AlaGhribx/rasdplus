# Rasd+ evaluation

Measured on 22 December 2026 on the development computer (Windows 10, PHP 8.3 without OPcache, MySQL 8.4).
Run the commands again on the final machine before quoting the figures in the thesis.

## 1. Functional tests

| Part | Command | Result |
|---|---|---|
| API | `cd backend && php artisan test` | 34 tests passed |
| Mobile | `cd mobile && flutter test` | 11 tests passed |
| Web | `cd web && npm run lint && npm run build` | no errors |

The API tests cover the full workflow: report, routing, processing, closure, notifications, access rights and exports.

## 2. Routing

The citizen chooses the category, and each category is one municipal service. Routing is therefore exact by construction: `ReportSubmissionTest` checks that a report reaches the agents of its service and no others. Errors can only come from the citizen's choice. They are corrected by rerouting (*Handle report → Routing*). The rate of wrong choices has to be measured with pilot users.

## 3. Duplicate grouping

`php artisan rasd:evaluate-duplicates --gps-error=10` replays 796 simulated reports (400 incidents, 396 true duplicates) over 2.5 × 2.5 km with a normally distributed GPS error. The labels are known because the incidents are simulated.

| Radius | F1, GPS error 5 m | F1, 10 m | F1, 15 m |
|---|---|---|---|
| 20 m | **98.7 %** | 83.2 % | 60.6 % |
| 30 m | 98.6 % | 94.2 % | 81.0 % |
| **40 m (used)** | 97.3 % | **95.7 %** | 90.5 % |
| 50 m | 96.1 % | 94.7 % | **91.6 %** |
| 60 m | 94.5 % | 93.2 % | 91.0 % |

At 40 m and a 10 m error: precision 93.9 %, recall 97.5 %, accuracy 96.5 %. This is a good compromise across the three error levels. The radius is set by `RASD_DUPLICATE_RADIUS_M`.

**Limit:** the set is simulated. A set labeled by hand from pilot reports would strengthen this result.

## 4. Response time

5,000 additional simulated reports, `php artisan serve`, no failed request:

| Page | 1 user, median / p95 | 10 users, median / p95 |
|---|---|---|
| Home counters | 183 / 189 ms | 1,787 / 1,828 ms |
| Map, 500 reports | 331 / 355 ms | 3,331 / 3,352 ms |
| Dashboard list, 100 reports | 242 / 261 ms | 2,505 / 2,559 ms |
| Dashboard statistics | 242 / 264 ms | 2,370 / 2,440 ms |

`artisan serve` answers one request at a time, so ten users wait for each other. The same counters behind Apache, with the 15 demo reports, take 260 ms (p95 about 280 ms) with 10 simultaneous users.

To repeat the test:

```bash
mysql -u root -e "CREATE DATABASE rasdplus_test CHARACTER SET utf8mb4"
cd backend
export DB_DATABASE=rasdplus_test        # PowerShell: $env:DB_DATABASE = 'rasdplus_test'
php artisan migrate --seed
php artisan db:seed --class=LoadTestSeeder
php artisan serve --port=8001 --no-reload
# in another terminal
node backend/tests/Performance/load-test.mjs http://localhost:8001/api 10 6
```

## 5. Still to be done by the team

- Interviews with municipal staff and citizens.
- Usability test with pilot users. Suggested tasks: report a problem, react to a duplicate, find the answer of the municipality, handle a report as an agent. Record success, time and errors, then a SUS questionnaire.
- Trial on real Android phones, including GPS accuracy and the camera.
