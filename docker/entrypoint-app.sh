#!/usr/bin/env sh
set -eu

cd /var/www/html

echo "[app] Installing PHP dependencies..."
composer install --no-interaction --prefer-dist

if [ ! -f .env ]; then
    echo "[app] Creating .env from .env.example..."
    cp .env.example .env
fi

# Ensure APP_KEY exists (compose env can override the rest).
if ! grep -q '^APP_KEY=base64:' .env 2>/dev/null; then
    echo "[app] Generating application key..."
    php artisan key:generate --force
fi

echo "[app] Waiting for MySQL at ${DB_HOST:-mysql}:${DB_PORT:-3306}..."
i=0
until php -r '
$host = getenv("DB_HOST") ?: "mysql";
$port = getenv("DB_PORT") ?: "3306";
$db   = getenv("DB_DATABASE") ?: "secret_santa";
$user = getenv("DB_USERNAME") ?: "secret_santa";
$pass = getenv("DB_PASSWORD") ?: "secret_santa";
new PDO("mysql:host={$host};port={$port};dbname={$db}", $user, $pass);
' >/dev/null 2>&1; do
    i=$((i + 1))
    if [ "$i" -ge 60 ]; then
        echo "[app] MySQL is not ready after 60s."
        exit 1
    fi
    sleep 1
done
echo "[app] MySQL is ready."

mkdir -p storage/framework/{cache,sessions,views} storage/logs bootstrap/cache
chmod -R ug+rwx storage bootstrap/cache || true

echo "[app] Running migrations..."
php artisan migrate --force

echo "[app] Seeding admin user..."
php artisan db:seed --force --class=AdminUserSeeder

echo "[app] Starting application..."
exec "$@"
