# Loops.so Setup Guide

Pace uses **Loops.so** (`src/server/loops.ts`, `src/server/email.ts`) for marketing, campaigns, contractor lifecycle emails, team invitations, client portal emails, and optional contractor activity alerts.

**Authentication boundary:** All authentication emails (sign-in, password reset, email verification) stay with **Neon Auth** (`src/lib/auth/server.ts`). Do **not** configure Neon Auth Custom SMTP or webhooks to point at Loops.

---

## Quick setup for Vercel (5 minutes)

1. **Verify your sending domain** in Loops (**Settings → Domain**) by adding the SPF, DKIM, and DMARC DNS records for your domain.
2. **Generate an API key** in Loops (**Settings → API**).
3. **Look through the emails.** The words and pictures are in `emails/catalog.mjs` and `emails/art/banners.ts`. After a change:
   ```sh
   bun run loops:assets   # redraws the pictures
   bun run emails:build   # rebuilds emails/lmx, emails/preview.html and docs/emails.md
   ```
   Open `emails/preview.html` in a browser to see all of them. `docs/emails.md` lists when each one goes out.
4. **Put everything in Loops** with one command:
   ```sh
   LOOPS_API_KEY="your-loops-api-key" APP_URL="https://your-live-site" LOOPS_FROM_EMAIL="hello" bun run loops:setup
   ```
   - `LOOPS_FROM_EMAIL` is the part before `@` (`hello` if left out). `LOOPS_FROM_NAME` is `Pace` if left out. Client emails always come from `{data.orgName} via Pace`.
   - `--draft-only` saves drafts without publishing. `--no-assets` skips the pictures.
   - It's safe to run again. Templates are matched by name and updated. Templates from the first version (such as "Pace: Client Portal Update") are left alone and can be deleted in Loops once the new IDs are in Vercel.
   - Marketing and getting-started emails are written to `emails/ready/`. Paste each one into a campaign or workflow. Loops adds the unsubscribe link and your mailing address, so set the address in Loops first.
5. **Add the printed variables in Vercel**:
   - Open **Vercel → Project → Settings → Environment Variables**.
   - Paste `LOOPS_API_KEY` (use a separate Loops team/key for Preview if you want staging isolation), the `LOOPS_TX_*` IDs printed by the script, and any optional `LOOPS_INTERNAL_NOTIFY_EMAIL` or `LOOPS_LIST_*` IDs.
   - Confirm **`NEXT_PUBLIC_SITE_URL`** is set to your live HTTPS domain (without a trailing slash), or set `APP_URL`.
6. **Redeploy Vercel** so the new environment variables take effect (Vercel only injects updated env vars into new deployments).
7. **Optional marketing workflows & lists:**
   - Create mailing lists in Loops for Updates, Demo Requests, and Contractors, then add their IDs as `LOOPS_LIST_UPDATES_ID`, `LOOPS_LIST_DEMO_ID`, and `LOOPS_LIST_CONTRACTORS_ID` in Vercel.
   - Create the workflows from `emails/ready/`. The trigger for each is in `docs/emails.md`.

---

## 1. Environment variables

Set these in `.env.local` for local dev and in Vercel (**Settings → Environment Variables**). See `.env.example`.

| Variable | Required | Purpose |
| --- | --- | --- |
| `LOOPS_API_KEY` | Yes (to send) | Loops API key from **Settings → API**. When unset, all Loops helpers safely no-op and return `false`. |
| `NEXT_PUBLIC_SITE_URL` / `APP_URL` | Yes | Base origin for invite and client portal links (`appOrigin()` prefers `APP_URL`, then falls back to `siteUrl()`). |
| `LOOPS_TX_*_ID` | For each email | One ID per template, printed by `bun run loops:setup`. `docs/emails.md` shows which is which. A client email without its own ID uses `LOOPS_TX_PORTAL_UPDATE_ID`, and a job alert uses `LOOPS_TX_CONTRACTOR_ALERT_ID`. |
| `LOOPS_INTERNAL_NOTIFY_EMAIL` | Optional | Internal recipient for demo request alerts. |
| `LOOPS_LIST_UPDATES_ID` | Optional | Mailing list ID for footer/marketing updates (`joinWithEmail`). |
| `LOOPS_LIST_DEMO_ID` | Optional | Mailing list ID for demo requests (`requestDemo`). |
| `LOOPS_LIST_CONTRACTORS_ID` | Optional | Mailing list ID for signed-up contractors (account creation, onboarding, team joins, quote/job lifecycle). |

## 2. Transactional templates & data variables

Every transactional email is sent with `addToAudience: false` so homeowners (`clients.email`) and invited teammates are never added to Pace's marketing audience or billed as subscribed contacts.

The details each template needs are listed at the top of its entry in Loops and come from `src/server/email.ts`. Every client email gets: `subject`, `heading`, `body`, `ctaLabel`, `portalUrl`, `orgName`, `logoUrl`, `projectName`, `clientName`, `clientFirst`, `replyTo`, `amount`, `dueOn`, `title`, `number`, `note`. Every job alert gets: `subject`, `contractorName`, `contractorFirst`, `orgName`, `projectName`, `title`, `detail`, `answer`, `appUrl`.

SVG logos don't show in mail apps, so those companies appear by name only. When a client only views a quote, nobody gets an email. Several messages within 15 minutes send one email.

**Sign-in emails** (`confirm-email`, `reset-password`) are designed but Neon Auth still sends its own plain ones. Using these needs a webhook for Neon's `send.otp` and `send.magic_link` events.

## 3. Custom contact properties (Audience & Campaigns)

Created automatically by `bun run loops:setup` (or manually under **Settings → Properties**):

| Property | Type | Notes |
| --- | --- | --- |
| `company` | string | Contractor company name or demo request company |
| `trade` | string | Primary trade from onboarding or company settings |
| `city` | string | Company city |
| `role` | string | Workspace role (`owner`, `admin`, `member`, `viewer`) |
| `orgId` | string | Pace organization UUID |
| `crewSize` | string | Crew size from `/demo` form |
| `hasWorkspace` | boolean | `false` on sign-up, `true` after onboarding or accepting a team invite |
| `hasCreatedJob` | boolean | `true` once the contractor creates a job |
| `hasSentQuote` | boolean | `true` once the contractor sends a quote |

Built-in Loops fields also populated: `email`, `userId`, `firstName`, `lastName`, `source`, `userGroup` (`lead`, `demo`, `contractor`). Routine updates never send `subscribed`, so existing unsubscribes are always preserved. On account deletion (`deleteAccount`), Pace calls `POST /v1/contacts/delete` with strictly one identifier (`userId` or `email`).

## 4. Workflow events

These events are sent via `POST /v1/events/send` inside Next.js `after()` callbacks:

| Event | Trigger | Event properties |
| --- | --- | --- |
| `lead_subscribed` | Footer / email capture form (`joinWithEmail`) | `source` |
| `demo_requested` | Demo request form (`requestDemo`) | `company`, `crewSize`, `message` |
| `account_created` | Account sign-up (`signUp`) | *(contact props only)* |
| `workspace_created` | Company onboarding (`createCompany`) | `company`, `trade` |
| `team_joined` | Team invite acceptance (`acceptInvite`) | `company`, `role` |
| `job_created` | Creating a job (`startJob`) | `jobName` |
| `quote_sent` | Sending a quote (`sendQuote`, `setQuoteStatus`) | `projectName`, `quoteNumber` |

## 5. Safe testing

Loops does not have a separate sandbox environment:
- Send test requests to `@example.com` or `@test.com` addresses. Loops returns `200` without delivering mail or affecting domain reputation.
- For a full staging environment, create a separate Loops team with its own `LOOPS_API_KEY` and set it on Vercel Preview deployments.
- Verify your sending domain (SPF, DKIM, DMARC) in Loops before sending to real recipients.
