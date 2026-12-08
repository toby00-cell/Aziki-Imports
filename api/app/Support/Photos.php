<?php

namespace App\Support;

use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;

/**
 * Store pictures. Every upload is decoded and saved again as a new JPEG, which
 * drops hidden data (including the GPS location phones attach) and anything
 * that isn't really a picture.
 */
class Photos
{
    private const MAX_PIXELS = 24_000_000;

    private const MAX_SIDE = 1600;

    public static function rules(): array
    {
        return ['required', 'file', 'mimes:jpg,jpeg,png,webp', 'max:6144'];
    }

    public static function disk()
    {
        return Storage::disk(config('stockwise.photos_disk'));
    }

    public static function url(?string $path): ?string
    {
        return $path ? self::disk()->url($path) : null;
    }

    public static function delete(?string ...$paths): void
    {
        foreach (array_filter($paths) as $path) {
            self::disk()->delete($path);
        }
    }

    /** @return array{path: string, width: int, height: int} */
    public static function store(UploadedFile $file, string $businessId): array
    {
        $info = @getimagesize($file->getRealPath());
        abort_unless($info && $info[0] > 0 && $info[1] > 0, 422, "That file isn't a readable picture");
        abort_if($info[0] * $info[1] > self::MAX_PIXELS, 422, 'That picture is too large. Use one under 24 megapixels.');

        $previous = ini_get('memory_limit');
        ini_set('memory_limit', '384M');
        try {
            $source = @imagecreatefromstring(file_get_contents($file->getRealPath()));
            abort_unless($source, 422, "That file isn't a readable picture");

            // Shrink first, then rotate, so rotating uses little memory.
            $scale = min(1, self::MAX_SIDE / max(imagesx($source), imagesy($source)));
            $width = max(1, (int) round(imagesx($source) * $scale));
            $height = max(1, (int) round(imagesy($source) * $scale));
            $picture = imagecreatetruecolor($width, $height);
            imagefill($picture, 0, 0, imagecolorallocate($picture, 255, 255, 255)); // see-through areas become white
            imagecopyresampled($picture, $source, 0, 0, 0, 0, $width, $height, imagesx($source), imagesy($source));
            unset($source);
            $picture = self::upright($picture, $file, $info[2]);

            ob_start();
            imagejpeg($picture, null, 82);
            $bytes = ob_get_clean();
            $result = ['width' => imagesx($picture), 'height' => imagesy($picture)];
        } finally {
            ini_set('memory_limit', $previous);
        }

        $path = "stores/{$businessId}/".Str::random(40).'.jpg';
        abort_unless(self::disk()->put($path, $bytes, 'public'), 500, "Couldn't save the picture");

        return ['path' => $path] + $result;
    }

    /** Phones often save photos sideways with a note saying how to turn them. */
    private static function upright(\GdImage $picture, UploadedFile $file, int $type): \GdImage
    {
        if ($type !== IMAGETYPE_JPEG || ! function_exists('exif_read_data')) {
            return $picture;
        }
        $angle = match ((int) (@exif_read_data($file->getRealPath())['Orientation'] ?? 1)) {
            3 => 180, 6 => -90, 8 => 90, default => 0,
        };

        return $angle ? imagerotate($picture, $angle, 0) : $picture;
    }
}
