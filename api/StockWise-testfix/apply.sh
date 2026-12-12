#!/usr/bin/env bash
set -euo pipefail
HERE="$(cd "$(dirname "$0")" && pwd)"
[ -f api/artisan ] || { echo "Run this from the project folder that contains api/."; exit 1; }
cp -R "$HERE/api/." api/
echo "Test fixes copied. Now: cd api && php artisan test"
