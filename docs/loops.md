# Loops.so Setup Guide

Pace uses **Loops.so** (`src/server/loops.ts`, `src/server/email.ts`) for marketing, campaigns, contractor lifecycle emails, team invitations, client portal emails, and optional contractor activity alerts.

**Authentication boundary:** All authentication emails (sign-in, password reset, email verification) stay with **Neon Auth** (`src/lib/auth/server.ts`). Do **not** configure Neon Auth Custom SMTP or webhooks to point at Loops.

---

## Quick setup for Vercel (5 minutes)

1. **Verify your sending domain** in Loops (**Settings → Domain**) by adding the SPF, DKIM, and DMARC DNS records for your domain.
2. **Generate an API key** in Loops (**Settings → API**).
3. **Generate email artwork and app screenshots** (already committed under `emails/assets/`; re-run whenever UI or branding changes):
   ```sh
   bun run loops:assets
   ```
   Generates `banner-pace-dark.png`, `banner-pace-light.png`, `banner-portal-strip.png`, `shot-workspace.png`, and `shot-client-link.png` alongside `pace-signal.png`.
4. **Provision all Pace properties, assets, and branded templates** with one command from this repo:
   ```sh
   LOOPS_API_KEY="your-loops-api-key" LOOPS_FROM_EMAIL="hello" bun run loops:setup
   ```
   - `LOOPS_FROM_EMAIL` is the local part before `@` (defaults to `hello`). Full addresses like `hello@yourdomain.com` are trimmed automatically.
   - `LOOPS_FROM_NAME` defaults to `Pace` (client portal emails use `{data.orgName} via Pace`).
   - Pass `--draft-only` if your DNS records are still propagating (or let the script gracefully save drafts if publish returns `422`).
   - Pass `--no-assets` (or `--no-logo`) to skip uploading PNG assets and fall back to text headers.
   - Re-running `bun run loops:setup` is safe and updates the same 4 templates in place. It also prints the uploaded asset URLs for `BANNER_PACE_DARK`, `SHOT_WORKSPACE`, and `SHOT_CLIENT_LINK` so you can paste them into the two workflow templates.
5. **Add the printed variables in Vercel**:
   - Open **Vercel → Project → Settings → Environment Variables**.
   - Paste `LOOPS_API_KEY` (use a separate Loops team/key for Preview if you want staging isolation), the 4 `LOOPS_TX_*` IDs printed by the script, and any optional `LOOPS_INTERNAL_NOTIFY_EMAIL` or `LOOPS_LIST_*` IDs.
   - Confirm **`NEXT_PUBLIC_SITE_URL`** is set to your live HTTPS domain (without a trailing slash), or set `APP_URL`.
6. **Redeploy Vercel** so the new environment variables take effect (Vercel only injects updated env vars into new deployments).
7. **Optional marketing workflows & lists:**
   - Create mailing lists in Loops for Updates, Demo Requests, and Contractors, then add their IDs as `LOOPS_LIST_UPDATES_ID`, `LOOPS_LIST_DEMO_ID`, and `LOOPS_LIST_CONTRACTORS_ID` in Vercel.
   - Create workflows triggered by `workspace_created` and `lead_subscribed` using the starter LMX designs in `emails/workflow-contractor-welcome.lmx` and `emails/workflow-updates-welcome.lmx`. Replace `https://your-pace-domain.vercel.app` with your live domain and replace `{{BANNER_PACE_DARK}}`, `{{SHOT_WORKSPACE}}`, and `{{SHOT_CLIENT_LINK}}` with the Loops asset URLs printed by `bun run loops:setup`.

---

## 1. Environment variables

Set these in `.env.local` for local dev and in Vercel (**Settings → Environment Variables**). See `.env.example`.

| Variable | Required | Purpose |
| --- | --- | --- |
| `LOOPS_API_KEY` | Yes (to send) | Loops API key from **Settings → API**. When unset, all Loops helpers safely no-op and return `false`. |
| `NEXT_PUBLIC_SITE_URL` / `APP_URL` | Yes | Base origin for invite and client portal links (`appOrigin()` prefers `APP_URL`, then falls back to `siteUrl()`). |
| `LOOPS_TX_TEAM_INVITE_ID` | For invites | Branded template (`emails/team-invite.lmx`) for team invitations (`inviteMember`). |
| `LOOPS_TX_PORTAL_UPDATE_ID` | For portal mail | Shared branded template (`emails/client-portal.lmx`) used for all client portal emails unless a per-kind override is set. |
| `LOOPS_TX_QUOTE_SENT_ID` | Optional | Override template for `quote_sent`. |
| `LOOPS_TX_CHANGE_SENT_ID` | Optional | Override template for `change_sent`. |
| `LOOPS_TX_DECISION_REQUESTED_ID` | Optional | Override template for `decision_requested` and `selection_requested`. |
| `LOOPS_TX_INVOICE_SENT_ID` | Optional | Override template for `invoice_sent`. |
| `LOOPS_TX_BILL_SENT_ID` | Optional | Override template for `bill_sent` (falls back to `LOOPS_TX_INVOICE_SENT_ID`, then `LOOPS_TX_PORTAL_UPDATE_ID`). |
| `LOOPS_TX_PORTAL_REMINDER_ID` | Optional | Override template for `portal_reminder` (`Nudge` / `Email client link`). |
| `LOOPS_TX_CONTRACTOR_ALERT_ID` | Optional | Branded template (`emails/contractor-alert.lmx`) for owner/admin email alerts on homeowner activity. |
| `LOOPS_TX_DEMO_ALERT_ID` | Optional | Branded template (`emails/demo-alert.lmx`) for internal demo request alerts (requires `LOOPS_INTERNAL_NOTIFY_EMAIL`). |
| `LOOPS_INTERNAL_NOTIFY_EMAIL` | Optional | Internal recipient for demo request alerts. |
| `LOOPS_LIST_UPDATES_ID` | Optional | Mailing list ID for footer/marketing updates (`joinWithEmail`). |
| `LOOPS_LIST_DEMO_ID` | Optional | Mailing list ID for demo requests (`requestDemo`). |
| `LOOPS_LIST_CONTRACTORS_ID` | Optional | Mailing list ID for signed-up contractors (account creation, onboarding, team joins, quote/job lifecycle). |

## 2. Transactional templates & data variables

Every transactional email is sent with `addToAudience: false` so homeowners (`clients.email`) and invited teammates are never added to Pace's marketing audience or billed as subscribed contacts.

Source templates live in `emails/*.lmx` and follow Pace Brand Kit v2 (`#F2F2EF` paper, `#FCFCFA` chalk card with `#D2D2CD` border, `#191918` ink, `#FF391A` signal primary button with ink label, `#62625E` graphite metadata, ASCII banners, and real app screenshots from `emails/assets/`).

### Team Invitation (`LOOPS_TX_TEAM_INVITE_ID` · `emails/team-invite.lmx`)
- **Subject:** `{data.subject}` · **Reply-To:** `{data.replyTo}`
- **Data variables:** `subject`, `inviterName`, `inviterEmail`, `replyTo`, `orgName`, `role`, `roleLabel`, `inviteUrl`

### Client Portal Updates (`LOOPS_TX_PORTAL_UPDATE_ID` · `emails/client-portal.lmx`)
- **From Name:** `{data.orgName} via Pace` · **Subject:** `{data.subject}` · **Reply-To:** `{data.replyTo}`
- **Data variables:** `kind`, `kindLabel`, `amountLabel`, `dueLabel`, `subject`, `heading`, `body`, `ctaLabel`, `portalUrl`, `orgName`, `projectName`, `clientName`, `clientFirst`, `replyTo`, `amount`, `dueOn`
- `kind` values: `quote_sent`, `change_sent`, `decision_requested`, `selection_requested`, `invoice_sent`, `bill_sent`, `portal_reminder`

### Contractor Activity Alert (`LOOPS_TX_CONTRACTOR_ALERT_ID` · `emails/contractor-alert.lmx`)
- **Subject:** `{data.subject}`
- **Data variables:** `subject`, `contractorName`, `contractorFirst`, `orgName`, `projectName`, `kind`, `kindLabel`, `title`, `appUrl`
- Note: Client views (`markQuoteViewed`) stay bell-only; client message bursts are throttled to one alert per 15-minute unread window.

### Internal Demo Request Alert (`LOOPS_TX_DEMO_ALERT_ID` · `emails/demo-alert.lmx`)
- **Subject:** `{data.subject}` · **Reply-To:** `{data.replyTo}`
- **Data variables:** `subject`, `name`, `email`, `replyTo`, `company`, `crewSize`, `message`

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
