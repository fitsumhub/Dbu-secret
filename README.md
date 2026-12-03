# DBU Confessions

Anonymous confession platform for Debre Birhan University: a Telegram Mini App for students, bot intake, moderated publication to a Telegram channel, discussion-group comments, reactions, and an admin dashboard (English/Amharic).

## Layout

```
apps/       miniapp (Telegram Mini App) · bot (Telegraf) · api (Fastify) · admin (Vite + React)
packages/   shared · database (Prisma) · validation · types
prisma/     schema.prisma
```

## Quick start

```bash
pnpm install
docker compose up -d          # Postgres
cp .env.example .env          # fill in secrets
pnpm --filter @dbu/database exec prisma migrate dev
pnpm db:seed
pnpm dev                      # Telegram Mini App on 0.0.0.0:3000 (root vite config serves apps/miniapp)
pnpm --filter @dbu/admin dev  # admin dashboard on :5173
pnpm dev:bot                  # Telegram bot (polling)
pnpm dev:api                  # API on :4000 (run alongside for the dashboard data)
```

## Status (Phase 1 skeleton)

- Monorepo, base configs, Prisma schema for users / categories / confessions / admins / reports / reactions / publications / moderation_actions / audit_logs.
- API: `/health`, `/api/v1/auth/login`, confession list + moderation queue + open reports + analytics summary (JWT-guarded), Telegram webhook stub with secret check.
- Bot: `/start`, `/menu`, `/submit`, `/lang_am`, `/cancel` with a basic submission flow and pending-status intake.
- Mini App (`apps/miniapp`): Telegram WebApp SDK, theme-driven CSS variables, feed with category filters and reactions, composer with MainButton/BackButton and haptics, profile with language switch (EN/አማርኛ). Feed reads the published API; posting requires verified `initData`.
- Admin: summary dashboard reading the analytics endpoint.

### Mini App media attachments

Confessions accept one optional JPG/PNG/WebP image (10 MB) or MP4/WebM video (20 MB), with a 10–3500 character caption. Uploads require verified Telegram initData, validate file signatures and enter the pending moderation queue. Media is stored privately in `MEDIA_DIR` (default `var/confession-media`, relative to the API working directory), keyed by confession ID without original filenames. Mount persistent storage at this path for deployment and back it up with the database; no schema migration is required. The submission route allows a 29 MB JSON body for base64 media; any reverse proxy must allow the same request size. Published media supports HTTP byte ranges; pending attachments are accessible only with an admin JWT. Files can contain identifying details or metadata; the composer warns users and does not promise metadata removal. Automatic channel publication is not implemented.

Not yet built: reviewer actions (approve/reject/revision), publication outbox worker, reaction handling, report filing from bot, tests, CI, and bot menu-button wiring to the Mini App URL.
