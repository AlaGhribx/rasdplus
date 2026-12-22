<?php

namespace Database\Seeders;

use Illuminate\Support\Facades\Storage;

/**
 * Draws simple street scenes for the demo reports, so that no real photo or place is needed.
 */
class DemoPhoto
{
    private const WIDTH = 960;

    private const HEIGHT = 640;

    private \GdImage $image;

    public static function make(string $scene, bool $repaired, string $path): string
    {
        $photo = new self;
        $photo->draw($scene, $repaired);

        ob_start();
        imagejpeg($photo->image, null, 82);
        Storage::disk('public')->put($path, (string) ob_get_clean());

        return $path;
    }

    private function __construct()
    {
        $this->image = imagecreatetruecolor(self::WIDTH, self::HEIGHT);
        imageantialias($this->image, true);
    }

    private function draw(string $scene, bool $repaired): void
    {
        $night = $scene === 'lighting';
        $this->street($night);

        match ($scene) {
            'lighting' => $this->lamp($repaired),
            'roads' => $this->pothole($repaired),
            'waste' => $this->waste($repaired),
            'water' => $this->leak($repaired),
        };
    }

    private function street(bool $night): void
    {
        [$top, $bottom] = $night ? [[13, 20, 42], [45, 55, 90]] : [[120, 185, 225], [240, 225, 195]];

        for ($y = 0; $y < 340; $y++) {
            $ratio = $y / 340;
            imageline($this->image, 0, $y, self::WIDTH, $y, $this->color(...array_map(
                fn (int $from, int $to): int => (int) ($from + ($to - $from) * $ratio), $top, $bottom
            )));
        }

        // Sand-coloured houses with the domed roofs typical of El Oued.
        $wall = $night ? [70, 66, 72] : [226, 200, 158];
        foreach ([[0, 190], [210, 150], [380, 210], [610, 160], [790, 170]] as $i => [$x, $width]) {
            $height = 120 + ($i % 3) * 25;
            $shade = array_map(fn (int $c): int => $c - ($i % 2) * 14, $wall);
            imagefilledarc($this->image, $x + intdiv($width, 2), 340 - $height, intdiv($width * 2, 3), 90, 180, 360, $this->color(...$shade), IMG_ARC_PIE);
            imagefilledrectangle($this->image, $x, 340 - $height, $x + $width, 340, $this->color(...$shade));
            $window = $night ? ($i % 2 ? [240, 200, 110] : [40, 42, 56]) : [92, 110, 120];
            imagefilledrectangle($this->image, $x + 30, 370 - $height, $x + 58, 412 - $height, $this->color(...$window));
            imagefilledrectangle($this->image, $x + $width - 60, 270, $x + $width - 25, 340, $this->color(...($night ? [48, 40, 40] : [122, 84, 52])));
        }

        imagefilledrectangle($this->image, 0, 340, self::WIDTH, 390, $this->color(...($night ? [62, 62, 72] : [196, 186, 170])));
        imagefilledrectangle($this->image, 0, 390, self::WIDTH, self::HEIGHT, $this->color(...($night ? [34, 36, 46] : [98, 100, 106])));

        for ($x = 20; $x < self::WIDTH; $x += 190) {
            imagefilledrectangle($this->image, $x, 505, $x + 100, 515, $this->color(...($night ? [120, 120, 120] : [235, 235, 225])));
        }
    }

    private function lamp(bool $repaired): void
    {
        if ($repaired) {
            for ($radius = 420; $radius > 20; $radius -= 20) {
                imagefilledellipse($this->image, 590, 130, $radius, $radius, $this->color(255, 214, 120, 122));
            }
            imagefilledpolygon($this->image, [560, 140, 620, 140, 800, 640, 380, 640], $this->color(255, 220, 130, 100));
        }

        $steel = $this->color(130, 138, 150);
        imagefilledrectangle($this->image, 474, 110, 486, 400, $steel);
        imagefilledrectangle($this->image, 474, 104, 600, 114, $steel);
        imagefilledrectangle($this->image, 556, 112, 624, 130, $steel);
        imagefilledellipse($this->image, 590, 134, 54, 22, $repaired ? $this->color(255, 244, 200) : $this->color(28, 30, 38));
    }

    private function pothole(bool $repaired): void
    {
        if ($repaired) {
            imagefilledellipse($this->image, 480, 545, 380, 120, $this->color(62, 64, 70));

            return;
        }

        imagefilledellipse($this->image, 480, 545, 380, 126, $this->color(74, 68, 62));
        imagefilledellipse($this->image, 486, 552, 320, 92, $this->color(40, 34, 30));
        mt_srand(7);
        for ($i = 0; $i < 46; $i++) {
            $size = mt_rand(8, 22);
            imagefilledellipse($this->image, mt_rand(270, 700), mt_rand(485, 615), $size, (int) ($size * 0.7), $this->color(128, 120, 110));
        }
    }

    private function waste(bool $repaired): void
    {
        imagefilledrectangle($this->image, 640, 290, 780, 420, $this->color(32, 110, 80));
        imagefilledrectangle($this->image, 630, 276, 790, 294, $this->color(24, 86, 62));
        imagefilledellipse($this->image, 666, 424, 26, 26, $this->color(30, 30, 30));
        imagefilledellipse($this->image, 756, 424, 26, 26, $this->color(30, 30, 30));

        if ($repaired) {
            return;
        }

        mt_srand(11);
        $colors = [[36, 38, 44], [52, 56, 66], [196, 200, 206], [60, 110, 170], [170, 130, 84]];
        for ($i = 0; $i < 34; $i++) {
            $size = mt_rand(46, 104);
            imagefilledellipse($this->image, mt_rand(290, 700), mt_rand(380, 460), $size, (int) ($size * 0.8), $this->color(...$colors[$i % 5]));
        }
    }

    private function leak(bool $repaired): void
    {
        imagefilledellipse($this->image, 480, 470, 130, 44, $this->color(66, 68, 74));
        imageellipse($this->image, 480, 470, 112, 34, $this->color(140, 144, 150));

        if ($repaired) {
            return;
        }

        imagefilledellipse($this->image, 500, 550, 700, 150, $this->color(86, 140, 176, 30));
        imagefilledellipse($this->image, 450, 530, 440, 80, $this->color(150, 196, 220, 50));
        for ($i = -4; $i <= 4; $i++) {
            imagefilledellipse($this->image, 480 + $i * 13, 440 + abs($i) * 9, 12, 70 - abs($i) * 8, $this->color(196, 226, 240, 30));
        }
    }

    private function color(int $red, int $green, int $blue, int $alpha = 0): int
    {
        return imagecolorallocatealpha($this->image, max(0, $red), max(0, $green), max(0, $blue), $alpha);
    }
}
