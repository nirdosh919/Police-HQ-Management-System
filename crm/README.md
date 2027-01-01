# Police HQ CRM

An independent demonstration of a complaint and case desk. Uses React, TypeScript, Vinext and a Cloudflare D1 binding. The dataset is fictional and dates use India Standard Time.

## Try the workflow

1. Use **New Complaint** to record a request. Select a station before assigning an officer. Choose a new, existing, or anonymous contact.
2. Open the complaint and choose **Create case**. The original complaint remains linked and moves from New to In progress.
3. Use **Add task** to schedule a deadline. Check the calendar and the officer's profile. Add notes or edit the status as work progresses.
4. Filter the dashboard by station, drill into any metric or category, then export the resulting register to CSV. Reports use creation dates and current status.

Use Ctrl+K or Command+K to search all stations. Dashboard cards show all-time counts. The percentage compares the most recent seven days with the previous seven, using creation dates within each displayed group and resolution dates for resolved complaints. The trend graph uses actual daily receipt and resolution dates.

## Scope

Use synthetic records only. This is a single-user demo with separate workspaces per hosted account. Officer directory entries do not grant logins. The demo sends no messages, creates no official FIRs and has no live agency integrations. Do not use it for real police records or emergency reporting. Shared team access, departmental authorization, a retention policy, backups, and operational review would be separate work.

## Development

Use Node.js 24 and npm. Run these commands from the repository root on the CRM branch.

```sh
cd crm
npm ci
npm run setup:local
npm run dev
```

Run `npm run setup:local` once per new database. On subsequent visits use `npm run dev` and open [the local dashboard](http://127.0.0.1:5173/). Keep the development server on loopback. In development the API uses a local preview identity. Production expects a trusted identity gateway and a D1 binding named DB. It rejects requests without an authenticated identity. No connection to the existing police administration API is needed.

```sh
npm run typecheck
npm test
```

## Implementation

- `app/model.ts` contains validation, relationships, status changes and history replay. `app/demo.ts` generates the same sample records from the first workspace timestamp. Preserve their IDs and generation order across changes.
- `app/api/desk/route.ts` stores an append-only revision stream per user. A stale update returns HTTP 409. Refresh before retrying it.
- `db/schema.ts` and `drizzle/` describe the schema and initial migration. Local and hosted databases are separate.
- `public/Inter-OFL.txt` and `scripts/vite/sites-vite-plugin.LICENSE` contain third-party notices.
