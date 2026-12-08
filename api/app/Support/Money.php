<?php

namespace App\Support;

class Money
{
    /** Amounts are stored in kobo. */
    public static function format(int $kobo, string $currency = 'NGN'): string
    {
        $number = number_format($kobo / 100, $kobo % 100 ? 2 : 0);

        return ($currency === 'NGN' ? '₦' : $currency.' ').$number;
    }
}
