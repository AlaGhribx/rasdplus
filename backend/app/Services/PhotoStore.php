<?php

namespace App\Services;

use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

/**
 * Stores citizen and agent photos as resized JPEG files without any metadata.
 */
class PhotoStore
{
    public function store(UploadedFile $file, string $directory): string
    {
        // A decoded 40-megapixel photo needs about 160 MB.
        ini_set('memory_limit', '512M');

        $source = @imagecreatefromstring((string) file_get_contents($file->getRealPath()));

        if ($source === false) {
            throw ValidationException::withMessages(['image' => __('messages.invalid_image')]);
        }

        $source = $this->applyOrientation($source, $file);
        $width = imagesx($source);
        $height = imagesy($source);
        $scale = min(1, config('rasdplus.photo.max_side_px') / max($width, $height));
        $targetWidth = max(1, (int) round($width * $scale));
        $targetHeight = max(1, (int) round($height * $scale));

        // White background, because JPEG has no transparency.
        $target = imagecreatetruecolor($targetWidth, $targetHeight);
        imagefill($target, 0, 0, imagecolorallocate($target, 255, 255, 255));
        imagecopyresampled($target, $source, 0, 0, 0, 0, $targetWidth, $targetHeight, $width, $height);

        ob_start();
        imagejpeg($target, null, config('rasdplus.photo.jpeg_quality'));
        $path = $directory.'/'.Str::uuid().'.jpg';
        Storage::disk('public')->put($path, (string) ob_get_clean());

        return $path;
    }

    public function delete(?string $path): void
    {
        if ($path) {
            Storage::disk('public')->delete($path);
        }
    }

    /**
     * Phones store the rotation in EXIF; it must be applied before the metadata is dropped.
     */
    private function applyOrientation(\GdImage $image, UploadedFile $file): \GdImage
    {
        if ($file->getMimeType() !== 'image/jpeg' || ! function_exists('exif_read_data')) {
            return $image;
        }

        $angle = match (@exif_read_data($file->getRealPath())['Orientation'] ?? 1) {
            3 => 180,
            6 => -90,
            8 => 90,
            default => 0,
        };

        return $angle ? imagerotate($image, $angle, 0) : $image;
    }
}
