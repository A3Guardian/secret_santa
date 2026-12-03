.PHONY: up down build logs shell artisan migrate fresh restart

up:
	docker compose up --build -d
	@echo ""
	@echo "App:   http://localhost:8000"
	@echo "Vite:  http://localhost:5173"
	@echo "MySQL: 127.0.0.1:3307 (user/pass/db: secret_santa)"
	@echo "Admin: admin@secret-santa.local / admin"

down:
	docker compose down

build:
	docker compose build --no-cache

logs:
	docker compose logs -f

shell:
	docker compose exec app sh

artisan:
	docker compose exec app php artisan $(cmd)

migrate:
	docker compose exec app php artisan migrate --force

fresh:
	docker compose exec app php artisan migrate:fresh --force

restart:
	docker compose restart
