# Secret Santa (Next.js)

Aplicație Secret Santa în română: admin pentru participanți/restricții + pagină cu cheie privată pentru extragere.

## Stack

- Next.js (App Router)
- Prisma + PostgreSQL
- Deploy nativ pe Vercel

## Local

```bash
cp .env.example .env
npm install
npm run db:up
npm run db:setup
npm run dev
```

- App: http://localhost:3000
- Admin: http://localhost:3000/admin
- Email: `admin@secret-santa.local`
- Parolă: `admin`

## Vercel

1. Importă repo-ul (Framework: Next.js)
2. Adaugă Postgres (Neon / Vercel Postgres)
3. Environment variables:
   - `DATABASE_URL`
   - `AUTH_SECRET` (string lung random)
   - `APP_URL` (URL-ul Vercel)
4. Build Command: `prisma migrate deploy && prisma db seed && next build`  
   sau rulează migrate/seed o dată din CLI după primul deploy
5. Deploy

## Flow

1. Admin adaugă participanți (cheia se generează automat)
2. Admin setează restricții
3. Distribui cheile privat
4. Fiecare intră pe `/` cu cheia și extrage
