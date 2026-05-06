# Vibecode Todo

Initial development slice for the PRD in `../_bmad-output/planning-artifacts/prd.md`.

## Stack

- Next.js App Router
- TypeScript
- Tailwind CSS
- Standalone Docker output for Coolify on a Hetzner server

## Implemented Slice

- Fast unstructured task capture
- Mock AI task structuring into editable task candidates
- Task table and Kanban views
- Labels, colors, priorities, statuses, and reminders
- Basic personalization inputs for working hours, usage pattern, and reminder behavior
- Privacy-safe admin screen for user permissions and operational diagnostics
- Local persistence through browser storage for the prototype

## Local Development

```bash
npm run dev
```

## Production Build

```bash
npm run build
npm run start
```

## Coolify Deployment

Use the included `docker-compose.yml` in Coolify. Configure these environment variables:

```bash
APP_PORT=3000
DATABASE_URL=file:/data/dev.db
OPENAI_API_KEY=your_openai_api_key_here
OPENAI_MODEL=gpt-4o-mini
```

The compose file mounts a persistent Docker volume at `/data` for the SQLite database. The container entrypoint runs `prisma db push` before starting Next.js so the database schema is created or updated on deploy.
