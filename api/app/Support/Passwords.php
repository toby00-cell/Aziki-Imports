<?php

namespace App\Support;

use Closure;

class Passwords
{
    // Published in the old repository; never accept them.
    private const PUBLISHED = ['owner-demo-pass', 'staff-demo-pass', 'changeme123'];

    public static function rules(): array
    {
        return ['required', 'string', 'min:10', 'max:72', function (string $attribute, mixed $value, Closure $fail) {
            if (self::isPublished((string) $value)) {
                $fail('That password is publicly known. Choose another.');
            }
        }];
    }

    public static function isPublished(string $password): bool
    {
        return in_array($password, self::PUBLISHED, true);
    }
}
