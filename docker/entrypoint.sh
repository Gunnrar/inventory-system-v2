#!/bin/sh
set -e

echo "[entrypoint] Running composer install..."
composer install --no-interaction --prefer-dist --optimize-autoloader 2>&1

echo "[entrypoint] Running migrations..."
php artisan migrate --force 2>&1

echo "[entrypoint] Clearing config cache..."
php artisan config:clear 2>&1

# If a command was provided, run it.
# Otherwise default to php-fpm.
if [ $# -gt 0 ]; then
    echo "[entrypoint] Running command: $*"
    exec "$@"
fi

echo "[entrypoint] Starting php-fpm..."
exec php-fpm
