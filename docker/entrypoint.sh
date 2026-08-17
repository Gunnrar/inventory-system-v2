#!/bin/sh
set -e

echo "[entrypoint] Running composer install..."
composer install --no-interaction --prefer-dist --optimize-autoloader 2>&1

echo "[entrypoint] Running migrations..."
php artisan migrate --force 2>&1

echo "[entrypoint] Clearing config cache..."
php artisan config:clear 2>&1

<<<<<<< HEAD
# If a command was provided (e.g. `php artisan horizon` for the queue-worker
# service), run it. Otherwise default to php-fpm. Previously this script
# hardcoded `exec php-fpm`, which swallowed the compose `command:` and meant
# Horizon never actually started.
if [ $# -gt 0 ]; then
    echo "[entrypoint] Running command: $*"
    exec "$@"
fi

echo "[entrypoint] Starting php-fpm..."
exec php-fpm
=======
if [ "$#" -gt 0 ]; then
    echo "[entrypoint] Starting custom command: $@"
    exec "$@"
else
    echo "[entrypoint] Starting php-fpm..."
    exec php-fpm
fi
>>>>>>> origin/SpeedUp
