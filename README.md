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

Use the included `Dockerfile`. Expose port `3000`. Future backend work should move local browser persistence to a database service such as PostgreSQL managed by Coolify.
