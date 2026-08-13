#!/bin/sh
set -e

echo "[entrypoint] Running composer install..."
composer install --no-interaction --prefer-dist --optimize-autoloader 2>&1

echo "[entrypoint] Running migrations..."
php artisan migrate --force 2>&1

echo "[entrypoint] Clearing config cache..."
php artisan config:clear 2>&1

echo "[entrypoint] Starting php-fpm..."
exec php-fpm
