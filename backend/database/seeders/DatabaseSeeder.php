<?php

namespace Database\Seeders;

use App\Enums\ReportStatus;
use App\Enums\UserRole;
use App\Models\Report;
use App\Models\Service;
use App\Models\User;
use App\Notifications\NewReportReceived;
use App\Notifications\ReportStatusChanged;
use Illuminate\Database\Seeder;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\Storage;

/**
 * Pilot dataset inspired by El Oued. People, reports and photos are fictional.
 */
class DatabaseSeeder extends Seeder
{
    public function run(): void
    {
        // Seeded images are regenerated, so the ones left by a previous seed are removed.
        Storage::disk('public')->deleteDirectory('demo');

        $services = $this->services();
        $users = $this->users($services);

        foreach ($this->reports() as $index => $row) {
            $this->report($index + 1, $row, $services, $users);
        }

        $this->linkDuplicates();
        $this->upvotes($users);
        $this->notifications($users);
    }

    /**
     * @return array<string, Service>
     */
    private function services(): array
    {
        return array_map(fn (array $service): Service => Service::create($service), [
            'lighting' => ['name_ar' => 'الإنارة العمومية', 'name_fr' => 'Éclairage Public', 'name_en' => 'Public Lighting', 'icon' => 'lightbulb', 'color' => '#CA8A04'],
            'roads' => ['name_ar' => 'الطرقات والأرصفة', 'name_fr' => 'Voirie et Trottoirs', 'name_en' => 'Roads & Pavements', 'icon' => 'road', 'color' => '#7C3AED'],
            'waste' => ['name_ar' => 'النظافة والبيئة', 'name_fr' => 'Propreté et Déchets', 'name_en' => 'Waste & Sanitation', 'icon' => 'trash', 'color' => '#15803D'],
            'water' => ['name_ar' => 'المياه والصرف الصحي', 'name_fr' => 'Eau et Assainissement', 'name_en' => 'Water & Sewage', 'icon' => 'droplet', 'color' => '#0369A1'],
        ]);
    }

    /**
     * @param  array<string, Service>  $services
     * @return array<string, User>
     */
    private function users(array $services): array
    {
        $accounts = [
            'admin' => ['مدير المنصة', 'admin@rasdplus.dz', UserRole::Admin, null],
            'lighting' => ['ياسين بالعيد', 'agent.lighting@rasdplus.dz', UserRole::Agent, $services['lighting']],
            'roads' => ['سمير حمادي', 'agent.roads@rasdplus.dz', UserRole::Agent, $services['roads']],
            'citizen' => ['أمينة بوزيد', 'citizen@rasdplus.dz', UserRole::Citizen, null],
            'citizen2' => ['Karim Mansouri', 'citizen2@rasdplus.dz', UserRole::Citizen, null],
        ];

        return array_map(function (array $account): User {
            [$name, $email, $role, $service] = $account;
            $user = new User(['name' => $name, 'email' => $email, 'password' => 'password']);
            $user->role = $role;
            $user->service()->associate($service);
            $user->save();

            return $user;
        }, $accounts);
    }

    /**
     * Each row: service, status, priority, author, days ago, days to resolution, latitude, longitude, address, title, description.
     *
     * @return list<array<int, mixed>>
     */
    private function reports(): array
    {
        return [
            ['lighting', 'resolved', 'high', 'citizen', 46, 3, 33.3683, 6.8674, 'وسط المدينة، الوادي', 'انقطاع الإنارة في الشارع الرئيسي', 'ثلاثة أعمدة إنارة متتالية مطفأة منذ أسبوع، والشارع مظلم تماما بعد المغرب.'],
            ['roads', 'resolved', 'high', 'citizen2', 41, 6, 33.3712, 6.8601, 'حي الرمال، الوادي', 'Nid-de-poule dangereux près du carrefour', "Un trou profond au milieu de la chaussée oblige les voitures à dévier vers l'autre voie."],
            ['waste', 'resolved', 'medium', 'citizen', 37, 2, 33.3645, 6.8732, 'حي النور، الوادي', 'تراكم النفايات بجانب المدرسة', 'الحاوية ممتلئة والأكياس مبعثرة على الرصيف أمام مدخل التلاميذ.'],
            ['water', 'resolved', 'high', 'citizen2', 33, 1, 33.3601, 6.8655, 'حي المصاعبة، الوادي', "Fuite d'eau potable sur le trottoir", "L'eau coule sans arrêt depuis deux jours et inonde l'entrée des maisons."],
            ['roads', 'resolved', 'low', 'citizen', 28, 9, 33.3738, 6.8745, 'حي تكسبت، الوادي', 'رصيف مكسور أمام الصيدلية', 'بلاطات الرصيف مكسورة وتعيق مرور كبار السن وعربات الأطفال.'],
            ['lighting', 'in_progress', 'medium', 'citizen2', 12, null, 33.3659, 6.8598, 'حي أولاد أحمد، الوادي', 'Lampadaire clignotant toute la nuit', "Le lampadaire devant la place s'allume et s'éteint sans arrêt."],
            ['roads', 'in_progress', 'high', 'citizen', 10, null, 33.3624, 6.8711, 'طريق المستشفى، الوادي', 'هبوط في الطريق بعد أشغال الحفر', 'لم يتم تعبيد الطريق بعد انتهاء الأشغال، وأصبح يشكل خطرا على الدراجات.'],
            ['waste', 'in_progress', 'medium', 'citizen2', 8, null, 33.3701, 6.8689, 'سوق الوادي', 'Dépôt sauvage derrière le marché', 'Des cartons et des déchets alimentaires sont jetés chaque soir au même endroit.'],
            ['water', 'in_progress', 'high', 'citizen', 7, null, 33.3752, 6.8662, 'حي 8 ماي، الوادي', 'انسداد بالوعة الصرف الصحي', 'المياه المستعملة تطفو فوق الطريق وتنبعث منها روائح كريهة.'],
            ['lighting', 'received', 'high', 'citizen', 5, null, 33.3581, 6.8702, 'حي الشهداء، الوادي', 'أسلاك كهربائية مكشوفة في عمود إنارة', 'غطاء العمود مفقود والأسلاك ظاهرة على مستوى يد الأطفال.'],
            ['roads', 'received', 'medium', 'citizen2', 4, null, 33.3690, 6.8790, 'حي النزلة، الوادي', 'Ralentisseur sans signalisation', 'Le dos-d’âne n’est pas peint et reste invisible la nuit.'],
            ['waste', 'received', 'low', 'citizen', 3, null, 33.3667, 6.8640, 'حي الأعشاش، الوادي', 'حاوية نفايات متضررة', 'الحاوية مكسورة الغطاء وتنتشر حولها الحشرات.'],
            ['water', 'received', 'medium', 'citizen2', 2, null, 33.3634, 6.8583, 'حي الصحن، الوادي', 'Regard ouvert au milieu de la rue', 'Le couvercle du regard a disparu, il y a un risque de chute.'],
            // Both of the following lie within 40 m of an earlier open report of the same service.
            ['roads', 'received', 'medium', 'citizen2', 2, null, 33.36258, 6.87122, "Route de l'hôpital, El Oued", 'Chaussée affaissée après travaux', "La route s'est affaissée au niveau de la tranchée rebouchée."],
            ['lighting', 'received', 'medium', 'citizen2', 1, null, 33.35795, 6.87038, 'Cité Chouhada, El Oued', 'Poteau électrique ouvert', 'Des fils sont visibles à la base du lampadaire.'],
        ];
    }

    /**
     * @param  array<int, mixed>  $row
     * @param  array<string, Service>  $services
     * @param  array<string, User>  $users
     */
    private function report(int $number, array $row, array $services, array $users): void
    {
        [$serviceKey, $status, $priority, $author, $daysAgo, $daysToResolve, $latitude, $longitude, $address, $title, $description] = $row;
        $createdAt = now()->subDays($daysAgo)->setTime(8 + $number % 10, ($number * 7) % 60);
        // Services without an agent are handled by the administrator.
        $agent = $users[$serviceKey] ?? $users['admin'];

        $report = new Report(compact('title', 'description', 'latitude', 'longitude', 'address'));
        $report->service()->associate($services[$serviceKey]);
        $report->user()->associate($users[$author]);
        $report->status = ReportStatus::from($status);
        $report->priority = $priority;
        $report->image_path = DemoPhoto::make($serviceKey, false, "demo/report-{$number}.jpg");
        $report->created_at = $createdAt;
        $report->updated_at = $createdAt;
        $this->log($report, $users[$author], null, ReportStatus::Received, null, $createdAt);

        if ($status !== 'received') {
            $startedAt = $createdAt->copy()->addHours(5 + $number);
            $report->assigned_agent_id = $agent->isAgent() ? $agent->id : null;
            $this->log($report, $agent, ReportStatus::Received, ReportStatus::InProgress, 'تمت معاينة الموقع وبرمجة تدخل الفرقة التقنية.', $startedAt);
        }

        if ($status === 'resolved') {
            $resolvedAt = $createdAt->copy()->addDays($daysToResolve)->addHours(3);
            $report->resolved_at = $resolvedAt;
            $photo = DemoPhoto::make($serviceKey, true, "demo/resolved-{$number}.jpg");
            $this->log($report, $agent, ReportStatus::InProgress, ReportStatus::Resolved, 'تم إصلاح المشكل. شكرا على مساهمتكم.', $resolvedAt, $photo);
        }
    }

    private function log(Report $report, User $author, ?ReportStatus $old, ReportStatus $new, ?string $comment, Carbon $at, ?string $photo = null): void
    {
        $report->save();
        $log = $report->logs()->make([
            'user_id' => $author->id, 'old_status' => $old, 'new_status' => $new,
            'comment' => $comment, 'resolution_image_path' => $photo,
        ]);
        $log->created_at = $at;
        $log->updated_at = $at;
        $log->save();
        $report->updated_at = $at;
        $report->save();
    }

    private function linkDuplicates(): void
    {
        foreach (['Chaussée affaissée après travaux' => 'هبوط في الطريق بعد أشغال الحفر', 'Poteau électrique ouvert' => 'أسلاك كهربائية مكشوفة في عمود إنارة'] as $duplicate => $original) {
            Report::firstWhere('title', $duplicate)->duplicateOf()->associate(Report::firstWhere('title', $original))->save();
        }
    }

    /**
     * @param  array<string, User>  $users
     */
    private function upvotes(array $users): void
    {
        foreach (Report::whereIn('status', ReportStatus::open())->get() as $report) {
            $other = $report->user_id === $users['citizen']->id ? $users['citizen2'] : $users['citizen'];

            if ($report->id % 3 !== 0) {
                $report->upvoters()->attach($other);
                $report->upvotes_count = 1;
                $report->save();
            }
        }
    }

    /**
     * @param  array<string, User>  $users
     */
    private function notifications(array $users): void
    {
        foreach (Report::where('status', ReportStatus::InProgress)->get() as $report) {
            $report->user->notifyNow(new ReportStatusChanged($report, $report->logs()->latest('id')->value('comment')));
        }

        foreach (Report::where('status', ReportStatus::Received)->with('service')->get() as $report) {
            User::where('role', UserRole::Agent)->where('service_id', $report->service_id)->get()
                ->each->notifyNow(new NewReportReceived($report));
        }
    }
}
