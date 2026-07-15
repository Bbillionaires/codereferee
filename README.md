# CodeReferee

A client portal for web dev agencies: clients leave feedback directly on their
live site, the agency reviews and ships it, and revision usage is tracked
against the agreed scope.

## What's here (phase 1)

- **Agency dashboard** — create clients/projects, review incoming change
  requests, approve/reject, and ship batches of them as a "revision" with a
  lines-changed count. Revisions beyond the included limit are flagged as
  overage.
- **Client portal** — clients log in to see their project's revision usage
  and the status of everything they've asked for.
- **Embeddable feedback widget** (`public/widget.js`) — a script tag the
  agency installs on the client's actual site. Clients click any element,
  leave a comment, and it shows up in the agency dashboard immediately — no
  login required for the client to submit feedback.
- **Email notifications** — the agency is emailed on new feedback; the client
  is emailed on status changes and when work ships. Falls back to
  console-logging until `RESEND_API_KEY` is set (see `src/lib/email.ts`).

Not yet built: the Claude-drafted-change auto-apply loop (phase 2) and Stripe
overage billing (phase 3).

## Local setup

```bash
npm install
cp .env.example .env   # fill in DATABASE_URL at minimum
npx prisma migrate dev
npm run db:seed        # creates a demo agency, client, and project
npm run dev
```

Seeded logins (from `npm run db:seed`):
- Agency: `admin@greenwood100inc.com` / `password123`
- Client: `client@acmebakery.test` / `password123`

## Installing the widget on a client's site

From a project's dashboard page, copy the embed snippet and add it before
`</body>` on the client's site:

```html
<script src="https://your-domain.com/widget.js" data-token="PROJECT_WIDGET_TOKEN" async></script>
```

## Stack

Next.js (App Router) + TypeScript, Prisma + PostgreSQL, Tailwind CSS,
NextAuth (credentials/JWT).
