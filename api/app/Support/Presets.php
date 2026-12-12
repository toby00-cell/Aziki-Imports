<?php

namespace App\Support;

class Presets
{
    /** @return list<string> */
    public static function keys(): array
    {
        return array_keys(config('presets.types'));
    }

    public static function for(?string $type): ?array
    {
        $found = $type ? config("presets.types.{$type}") : null;

        return $found ? ['key' => $type] + $found : null;
    }

    public static function all(): array
    {
        return collect(config('presets.types'))->map(fn ($p, $key) => ['key' => $key] + $p)->values()->all();
    }
}
