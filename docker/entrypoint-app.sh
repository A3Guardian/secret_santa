#!/usr/bin/env sh
set -eu

cd /var/www/html

# Railway MySQL plugin vars -> Laravel DB_* if missing
export DB_CONNECTION="${DB_CONNECTION:-mysql}"
export DB_HOST="${DB_HOST:-${MYSQLHOST:-mysql}}"
export DB_PORT="${DB_PORT:-${MYSQLPORT:-3306}}"
export DB_DATABASE="${DB_DATABASE:-${MYSQLDATABASE:-secret_santa}}"
export DB_USERNAME="${DB_USERNAME:-${MYSQLUSER:-secret_santa}}"
export DB_PASSWORD="${DB_PASSWORD:-${MYSQLPASSWORD:-secret_santa}}"

if [ -n "${RAILWAY_PUBLIC_DOMAIN:-}" ] && [ -z "${APP_URL:-}" ]; then
    export APP_URL="https://${RAILWAY_PUBLIC_DOMAIN}"
fi

# Local/dev image: source may be volume-mounted without vendor.
if [ -f composer.json ] && [ ! -d vendor ]; then
    echo "[app] Installing PHP dependencies..."
    export COMPOSER_ALLOW_SUPERUSER="${COMPOSER_ALLOW_SUPERUSER:-1}"
    composer install --no-interaction --prefer-dist
elif [ ! -f composer.json ]; then
    echo "[app] ERROR: composer.json missing in $(pwd). Image was built without app source."
    ls -la
    exit 1
fi

if [ ! -f .env ] && [ -f .env.example ]; then
    echo "[app] Creating .env from .env.example..."
    cp .env.example .env
fi

if [ -z "${APP_KEY:-}" ]; then
    if [ -f .env ] && grep -q '^APP_KEY=base64:' .env; then
        :
    else
        echo "[app] Generating application key..."
        php artisan key:generate --force
    fi
fi

echo "[app] Waiting for MySQL at ${DB_HOST}:${DB_PORT}..."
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
    if [ "$i" -ge 90 ]; then
        echo "[app] MySQL is not ready after 90s."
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

PORT_TO_USE="${PORT:-8000}"
echo "[app] Starting application on port ${PORT_TO_USE}..."

if [ "$#" -eq 0 ]; then
    set -- php artisan serve --host=0.0.0.0 --port="${PORT_TO_USE}"
elif [ "$1" = "php" ] && [ "${2:-}" = "artisan" ] && [ "${3:-}" = "serve" ]; then
    set -- php artisan serve --host=0.0.0.0 --port="${PORT_TO_USE}"
fi

exec "$@"
