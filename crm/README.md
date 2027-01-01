# Police HQ CRM

An independent demonstration of a complaint and case desk. Uses React, TypeScript, Vinext and a Cloudflare D1 binding. The dataset is fictional and dates use India Standard Time.

## Start from VS Code on Windows

Install Git, Node.js 24 with npm, and VS Code. Restart VS Code if you just installed any of them. For a fresh checkout, open **Terminal → New Terminal** in VS Code, choose PowerShell and run the following.

```powershell
Set-Location $HOME
git clone --single-branch --branch feature/police-hq-crm https://github.com/nirdosh919/Police-HQ-Management-System.git PoliceHQ-CRM
if ($LASTEXITCODE -eq 0) { code .\PoliceHQ-CRM\crm }
```

If you have this branch already, use **File → Open Folder** and select the `crm` folder containing `package.json`. If you use a ZIP, extract it first.

1. In the CRM window, press **Ctrl + Shift + B** to run **Start Police HQ CRM**. You can also type `npm.cmd run local` in its PowerShell terminal.
2. Wait for the server URL to appear. Click [the dashboard](http://127.0.0.1:5173/) or use the port printed by the terminal. Leave that terminal running.
3. Edit `app/page.tsx` for navigation, `app/register.tsx` for lists, `app/dialogs.tsx` for forms, `app/charts.tsx` for charts, and `app/globals.css` for styling. Save with **Ctrl + S** to refresh the preview.
4. Stop the task with **Ctrl + C** in its terminal. Use the same shortcut **Ctrl + Shift + B** next time.

The first run needs internet to install packages. It prepares the local configuration and creates the initial table only if absent. The demo saves data under `.wrangler/state` on this computer, separately from the hosted demo. Keep that folder to retain changes. If you pull a new dependency lockfile, stop the server and run `npm.cmd ci` again before starting.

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

You can rerun `npm run setup:local` to check the local schema without starting the server. On subsequent visits use `npm run dev` and open [the local dashboard](http://127.0.0.1:5173/). Keep the development server on loopback. In development the API uses a local preview identity. Production expects a trusted identity gateway and a D1 binding named DB. It rejects requests without an authenticated identity. No connection to the existing police administration API is needed.

```sh
npm run typecheck
npm test
```

## Implementation

- `app/model.ts` contains validation, relationships, status changes and history replay. `app/demo.ts` generates the same sample records from the first workspace timestamp. Preserve their IDs and generation order across changes.
- `app/api/desk/route.ts` stores an append-only revision stream per user. A stale update returns HTTP 409. Refresh before retrying it.
- `db/schema.ts` and `drizzle/` describe the schema and initial migration. Local and hosted databases are separate.
- `public/Inter-OFL.txt` and `scripts/vite/sites-vite-plugin.LICENSE` contain third-party notices.
