#!/usr/bin/env sh
set -eu

cd /var/www/html

echo "[vite] Installing Node dependencies..."
npm install

echo "[vite] Starting Vite dev server..."
exec npm run dev -- --host 0.0.0.0 --port 5173
