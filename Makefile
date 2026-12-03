.PHONY: up down setup dev

up:
	docker compose up -d

down:
	docker compose down

setup:
	npm install
	docker compose up -d
	npx prisma migrate dev --name init
	npm run db:seed

dev:
	npm run dev
