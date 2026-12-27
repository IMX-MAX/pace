# Pace emails

Built from `emails/catalog.mjs` by `bun run emails:build`. Don't edit this list by hand.

"Sent today" means the app has the code to send it once Loops is set up. The rest are designed and ready to be connected.

## To homeowners

Sent for the contractor, with their name and logo first.

| Email | When it goes out | Subject | Sent today? | Template |
| --- | --- | --- | --- | --- |
| Here's your link | The contractor emails a client their link. | Your page for {projectName} | Yes | `client-link` · `LOOPS_TX_CLIENT_LINK_ID` |
| Your quote is ready | The contractor sends a quote. | Your quote for {projectName} is ready | Yes | `client-quote` · `LOOPS_TX_QUOTE_SENT_ID` |
| Your quote changed | The contractor sends a new version of a quote. | New version of your quote for {projectName} | Not yet | `client-quote-new` |
| Your quote is waiting | The contractor taps the reminder on a quote nobody has answered. | Your quote for {projectName} is still open | Yes | `client-quote-reminder` · `LOOPS_TX_QUOTE_REMINDER_ID` |
| You approved the quote | The client approves a quote. This is their copy. | You approved the quote for {projectName} | Not yet | `client-quote-approved` |
| A change to approve | The contractor sends a change to the job. | A change to approve: {title} | Yes | `client-change` · `LOOPS_TX_CHANGE_SENT_ID` |
| A change is waiting | The contractor taps the reminder on a change nobody has answered. | A change on {projectName} needs your answer | Yes | `client-change-reminder` · `LOOPS_TX_CHANGE_REMINDER_ID` |
| You approved a change | The client approves a change. This is their copy. | You approved: {title} | Not yet | `client-change-approved` |
| A question for you | The contractor asks the client to decide something. | Quick question about {projectName} | Yes | `client-question` · `LOOPS_TX_DECISION_REQUESTED_ID` |
| Pick a finish | The contractor adds tile, taps, paint or other options to choose from. | Time to pick: {title} | Yes | `client-choose` · `LOOPS_TX_SELECTION_REQUESTED_ID` |
| A payment is due | The contractor bills for a stage of the job. | Bill {number} for {projectName}: {amount} | Yes | `client-bill` · `LOOPS_TX_INVOICE_SENT_ID` |
| Payment reminder | A payment is coming up or is late. | Reminder: {amount} due {dueOn} | Not yet | `client-bill-reminder` |
| Payment received | The contractor marks a payment as received. | {orgName} got your payment | Not yet | `client-paid` |
| Work starts soon | A few days before the job starts. | We start {projectName} on {startDate} | Not yet | `client-start` |
| The dates moved | The contractor moves the schedule and wants the client to know. | New dates for {projectName} | Not yet | `client-dates` |
| This week on your job | Once a week, if there are new photos or updates. | This week on {projectName} | Not yet | `client-progress` |
| New message | The contractor writes to the client. | {senderName} sent you a message | Not yet | `client-message` |
| Your final bill | The contractor sends the last bill. | Your final bill for {projectName} | Yes | `client-final-bill` · `LOOPS_TX_BILL_SENT_ID` |
| Your job is finished | The contractor marks the job as done. | {projectName} is finished | Not yet | `client-done` |
| Any other update | The backup. Used for anything that doesn't have its own email. | {subject} | Yes | `client-update` · `LOOPS_TX_PORTAL_UPDATE_ID` |

## Job news for contractors

Sent when something happens on a job.

| Email | When it goes out | Subject | Sent today? | Template |
| --- | --- | --- | --- | --- |
| Quote approved | A client approves a quote. | You got the job: {projectName} | Yes | `alert-quote-approved` · `LOOPS_TX_ALERT_QUOTE_APPROVED_ID` |
| Change approved | A client approves a change. | Approved: {detail} | Yes | `alert-change-approved` · `LOOPS_TX_ALERT_CHANGE_APPROVED_ID` |
| Change declined | A client says no to a change. | Declined: {detail} | Yes | `alert-change-declined` · `LOOPS_TX_ALERT_CHANGE_DECLINED_ID` |
| Your client answered | A client answers a question or picks a finish. | You have an answer on {projectName} | Yes | `alert-answer` · `LOOPS_TX_ALERT_DECISION_ANSWERED_ID` |
| New message from a client | A client writes. Several messages in a row send one email. | New message on {projectName} | Yes | `alert-message` · `LOOPS_TX_ALERT_MESSAGE_ID` |
| Quote not answered | A quote has been open for five days with no answer. | No answer yet on {projectName} | Not yet | `alert-quiet` |
| Your week | Monday morning. | Your week: {jobCount} jobs on the go | Not yet | `alert-week` |
| Any other job news | The backup. Used for anything that doesn't have its own email. | {subject} | Yes | `contractor-alert` · `LOOPS_TX_CONTRACTOR_ALERT_ID` |

## Account and team

Signing up, passwords and inviting people.

| Email | When it goes out | Subject | Sent today? | Template |
| --- | --- | --- | --- | --- |
| Confirm your email | Someone signs up, or signs in with a code. | {code} is your Pace code | Not yet | `confirm-email` |
| Reset your password | Someone forgets their password. | Reset your Pace password | Not yet | `reset-password` |
| Your password changed | Right after a password is changed. | Your Pace password was changed | Not yet | `password-changed` |
| Your email changed | Someone changes the email they sign in with. Sent to the old address. | Your Pace email was changed | Not yet | `email-changed` |
| Join the team | Someone is invited to a company. | {inviterName} added you to {orgName} | Yes | `team-invite` · `LOOPS_TX_TEAM_INVITE_ID` |
| Your invite ends soon | Three days before an unused invite runs out. | Your invite to {orgName} ends {expiresOn} | Not yet | `team-invite-reminder` |
| Someone joined | A teammate accepts an invite. Sent to the person who invited them. | {memberName} joined {orgName} | Not yet | `team-joined` |
| Your account is deleted | After someone deletes their account. | Your Pace account is deleted | Not yet | `account-deleted` |

## Plan and payments

For when card payments are turned on.

| Email | When it goes out | Subject | Sent today? | Template |
| --- | --- | --- | --- | --- |
| Your plan started | Someone starts paying. | You're on the Pace plan | Not yet | `plan-started` |
| Your receipt | Each time a payment goes through. | Your Pace receipt: {amount} | Not yet | `plan-receipt` |
| Payment didn't go through | A card is declined. | Your Pace payment didn't go through | Not yet | `plan-failed` |
| Your year is almost up | 30 days before a yearly plan renews. | Your Pace plan renews {renewsOn} | Not yet | `plan-renews` |
| Your plan is cancelled | Someone cancels. | Your Pace plan is cancelled | Not yet | `plan-cancelled` |
| Assistant almost used up | A company has used 80% of its monthly AI allowance. | You've used {percent} of this month's assistant | Not yet | `plan-usage` |

## Getting started

A short series after someone signs up.

| Email | When it goes out | Subject | Sent today? | Template |
| --- | --- | --- | --- | --- |
| Welcome | Right after a company is set up. | Welcome to Pace | Yes | `start-welcome` · workspace_created |
| Add your first job | Two days after signing up, if there's no job yet. | Got a job on the go? Put it in Pace | Not yet | `start-first-job` · account_created, no job after 2 days |
| Send your first quote | Two days after adding a job, if no quote has been sent. | Price your next job by talking | Not yet | `start-first-quote` · job_created, no quote after 2 days |
| Get paid for extras | Three days after the first quote is sent. | "While you're here, could you also..." | Not yet | `start-changes` · quote_sent, after 3 days |
| How's it going? | A month in. Looks like a note from a person, on purpose. | How's Pace working for you? | Not yet | `start-check-in` · account_created, after 30 days |
| Come back | No sign-in for 45 days. | Your jobs are still here | Not yet | `start-come-back` · no sign-in for 45 days |

## Marketing

Demos, news and guides.

| Email | When it goes out | Subject | Sent today? | Template |
| --- | --- | --- | --- | --- |
| Thanks for signing up | Someone leaves their email on the website. | You're on the list | Yes | `news-signup` · lead_subscribed |
| Demo request received | Someone asks for a demo. | We got your demo request | Not yet | `demo-booked` · demo_requested |
| After the demo | The day after a demo. | Thanks for your time yesterday | Not yet | `demo-after` · sent by hand after a demo |
| Monthly news | Once a month. Swap in what's new. | New in Pace: one schedule for every job | Not yet | `news-monthly` · campaign |
| Something new | When one big thing launches. Swap in the feature. | The last bill, without the argument | Not yet | `news-feature` · campaign |
| A useful guide | When there's a new guide. Swap in the topic. | Stop the "what's next?" calls | Not yet | `news-guide` · campaign |
| Pace next to the others | For people looking at other apps. | Picking an app for your crew? | Not yet | `news-compare` · campaign |
| Spring is coming | Late winter. Change the season and send it again in fall. | Spring jobs get booked now | Not yet | `news-season` · campaign |
| New demo request (to us) | Someone asks for a demo. Sent to the Pace team only. | Demo request from {name} | Yes | `demo-alert` · `LOOPS_TX_DEMO_ALERT_ID` |
