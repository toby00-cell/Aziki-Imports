<?php

namespace App\Support;

class Colour
{
    public const HEX = '/^#[0-9a-fA-F]{6}$/D';

    /** Contrast of white text on this colour, as defined by the web accessibility rules. */
    public static function contrastWithWhite(string $hex): float
    {
        $channels = array_map(function (string $pair) {
            $c = hexdec($pair) / 255;

            return $c <= 0.03928 ? $c / 12.92 : (($c + 0.055) / 1.055) ** 2.4;
        }, str_split(ltrim($hex, '#'), 2));
        $luminance = 0.2126 * $channels[0] + 0.7152 * $channels[1] + 0.0722 * $channels[2];

        return 1.05 / ($luminance + 0.05);
    }
}
