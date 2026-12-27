/* Every email Pace sends, in one place. `bun run emails:build` turns this into the Loops templates in emails/lmx
   and the preview page. Change the words here, never in the built files.

   A `{name}` in the text is filled in when the email is sent. **Bold** is bold.
   app: "now" is sent by the app. "loops" is sent by a workflow in Loops, when the app reports the event in `trigger`.
   "hand" is one you send yourself from Loops. "next" is designed, but nothing sends it yet.
   kind: "tx" goes to one person because of something that happened. "news" is marketing or a getting-started email,
   so Loops adds the unsubscribe link and mailing address. */

const h = (text) => ({ t: "h", text });
const h2 = (text) => ({ t: "h2", text });
const p = (text) => ({ t: "p", text });
const small = (text) => ({ t: "small", text });
const big = (value, label, when) => ({ t: "big", value, label, when });
const rows = (...list) => ({ t: "rows", list });
const said = (text, when) => ({ t: "said", text, when });
const steps = (...list) => ({ t: "steps", list });
const code = (value) => ({ t: "code", value });
const button = (label, href) => ({ t: "button", label, href });
const link = (label, href) => ({ t: "link", label, href });
const pic = (name, alt) => ({ t: "pic", name, alt });

const job = "{portalUrl}";
const app = "{{SITE_URL}}/app";
const site = "{{SITE_URL}}";
const noAccount = small("There's nothing to sign up for. The button opens your private page.");

export const groups = [
  { id: "homeowner", name: "To homeowners", about: "Sent for the contractor, with their name and logo first." },
  { id: "job", name: "Job news for contractors", about: "Sent when something happens on a job." },
  { id: "account", name: "Account and team", about: "Signing up, passwords and inviting people." },
  { id: "plan", name: "Plan and payments", about: "For when card payments are turned on." },
  { id: "start", name: "Getting started", about: "A short series after someone signs up." },
  { id: "news", name: "Marketing", about: "Demos, news and guides." },
];

export const emails = [
  /* ---------- To homeowners ---------- */
  {
    id: "client-link", group: "homeowner", name: "Here's your link", app: "now", env: "LOOPS_TX_CLIENT_LINK_ID", art: "client-link",
    when: "The contractor emails a client their link.",
    subject: "Your page for {projectName}", preview: "The quote, dates, photos and bills for your job, all in one place.",
    body: [h("Everything about {projectName}, in one place."), p("Hi {clientFirst}, this is your page for the job. You'll find the quote, the dates, photos of the work and every bill here. It stays up to date from start to finish."), button("Open my page", job), small("Save this email. The same link works for the whole job, and there's nothing to sign up for.")],
  },
  {
    id: "client-quote", group: "homeowner", name: "Your quote is ready", app: "now", env: "LOOPS_TX_QUOTE_SENT_ID", art: "client-quote",
    when: "The contractor sends a quote.",
    subject: "Your quote for {projectName} is ready", preview: "{amount}. See what's included and approve it from your phone.",
    body: [h("Your quote is ready, {clientFirst}."), p("{orgName} priced the work for {projectName}. Take your time and look through each part."), big("{amount}", "Total for {projectName}"), button("See the quote", job), small("If it looks good, you can approve it on the page. If something's off, reply to this email.")],
  },
  {
    id: "client-quote-new", group: "homeowner", name: "Your quote changed", app: "now", env: "LOOPS_TX_QUOTE_UPDATED_ID", art: "client-quote",
    when: "The contractor sends a new version of a quote.",
    subject: "New version of your quote for {projectName}", preview: "The total is now {amount}.",
    body: [h("Your quote has been updated."), p("{orgName} made changes to the quote for {projectName}. This one replaces the last one."), big("{amount}", "New total"), button("See the new quote", job)],
  },
  {
    id: "client-quote-reminder", group: "homeowner", name: "Your quote is waiting", app: "now", env: "LOOPS_TX_QUOTE_REMINDER_ID", art: "client-quote",
    when: "The contractor taps the reminder on a quote nobody has answered.",
    subject: "Your quote for {projectName} is still open", preview: "Have a look when you get a minute.",
    body: [h("Your quote is still waiting for you."), p("Hi {clientFirst}, {orgName} is holding off on {projectName} until you've had a look at the quote."), button("See the quote", job), small("Have a question first? Reply to this email and it goes straight to {orgName}.")],
  },
  {
    id: "client-quote-approved", group: "homeowner", name: "You approved the quote", app: "now", env: "LOOPS_TX_QUOTE_COPY_ID", art: "client-yes",
    when: "The client approves a quote. This is their copy.",
    subject: "You approved the quote for {projectName}", preview: "Keep this email. It's your copy.",
    body: [h("You're all set, {clientFirst}."), p("You approved the quote for {projectName}. This email is your copy."), big("{amount}", "Agreed total"), rows(["Approved by", "{clientName}"], ["When", "{approvedAt}"], ["First payment", "{deposit}"]), button("See what you approved", job), small("The price only changes if you approve a change.")],
  },
  {
    id: "client-change", group: "homeowner", name: "A change to approve", app: "now", env: "LOOPS_TX_CHANGE_SENT_ID", art: "client-change",
    when: "The contractor sends a change to the job.",
    subject: "A change to approve: {title}", preview: "{amount}. Nothing happens until you say yes.",
    body: [h("There's a change to look at."), p("{orgName} would like your OK on a change to {projectName}. They won't start on it until you say yes."), big("{amount}", "{title}"), rows(["Finish date", "{note}"]), button("Say yes or no", job), small("Not sure about it? Reply to this email and talk it over first.")],
  },
  {
    id: "client-change-reminder", group: "homeowner", name: "A change is waiting", app: "now", env: "LOOPS_TX_CHANGE_REMINDER_ID", art: "client-change",
    when: "The contractor taps the reminder on a change nobody has answered.",
    subject: "A change on {projectName} needs your answer", preview: "The crew is waiting to hear from you.",
    body: [h("A change is waiting for your answer."), p("Hi {clientFirst}, {orgName} needs a yes or no before they can carry on with this part of {projectName}."), button("See the change", job), noAccount],
  },
  {
    id: "client-change-approved", group: "homeowner", name: "You approved a change", app: "now", env: "LOOPS_TX_CHANGE_COPY_ID", art: "client-yes",
    when: "The client approves a change. This is their copy.",
    subject: "You approved: {title}", preview: "The new total is {newTotal}.",
    body: [h("Got it. The change is approved."), p("{orgName} can go ahead now. This email is your copy."), big("{newTotal}", "New total for {projectName}"), rows(["The change", "{title}"], ["Price", "{amount}"], ["Finish date", "{note}"], ["Approved", "{approvedAt}"]), button("See the job", job)],
  },
  {
    id: "client-question", group: "homeowner", name: "A question for you", app: "now", env: "LOOPS_TX_DECISION_REQUESTED_ID", art: "client-question",
    when: "The contractor asks the client to decide something.",
    subject: "Quick question about {projectName}", preview: "{title}",
    body: [h("{title}"), p("Hi {clientFirst}, {orgName} needs your answer to keep {projectName} moving."), rows(["Answer by", "{dueOn}"]), button("Pick an answer", job), noAccount],
  },
  {
    id: "client-choose", group: "homeowner", name: "Pick a finish", app: "now", env: "LOOPS_TX_SELECTION_REQUESTED_ID", art: "client-choose",
    when: "The contractor adds tile, taps, paint or other options to choose from.",
    subject: "Time to pick: {title}", preview: "Your options for {projectName} are ready.",
    body: [h("Time to pick: {title}."), p("{orgName} added a few options for {projectName}. You'll see the price of each one next to what's already in your budget."), rows(["In your budget", "{amount}"], ["Pick by", "{dueOn}"]), button("See the options", job), small("If you pick something that costs more or less, your total updates to match.")],
  },
  {
    id: "client-bill", group: "homeowner", name: "A payment is due", app: "now", env: "LOOPS_TX_INVOICE_SENT_ID", art: "client-money",
    when: "The contractor bills for a stage of the job.",
    subject: "Bill {number} for {projectName}: {amount}", preview: "Due {dueOn}.",
    body: [h("Your next payment is ready."), p("Hi {clientFirst}, this is the bill for the next part of {projectName}."), big("{amount}", "Due {dueOn}"), rows(["For", "{title}"], ["Bill number", "{number}"]), button("See the bill", job), small("Pay {orgName} the way you've agreed with them. Pace doesn't take the payment.")],
  },
  {
    id: "client-bill-reminder", group: "homeowner", name: "Payment reminder", app: "now", env: "LOOPS_TX_BILL_REMINDER_ID", art: "client-late",
    when: "Two days before a payment is due, and again if it's three days late.",
    subject: "Reminder: {amount} due {dueOn}", preview: "Bill {number} for {projectName}.",
    body: [h("A quick reminder about your payment."), p("Hi {clientFirst}, bill {number} for {projectName} is still open. If you've already paid, thank you, and please ignore this."), big("{amount}", "Due {dueOn}"), button("See the bill", job), small("Is something wrong with the bill? Reply and let {orgName} know.")],
  },
  {
    id: "client-paid", group: "homeowner", name: "Payment received", app: "now", env: "LOOPS_TX_PAYMENT_RECEIVED_ID", art: "client-yes",
    when: "The contractor marks a payment as received.",
    subject: "{orgName} got your payment", preview: "{amount}. Thank you.",
    body: [h("Thanks, {clientFirst}. Your payment came through."), big("{amount}", "Received {paidOn}"), rows(["For", "{title}"], ["Paid so far", "{paidTotal}"], ["Left to pay", "{balance}"]), button("See all payments", job)],
  },
  {
    id: "client-start", group: "homeowner", name: "Work starts soon", app: "now", env: "LOOPS_TX_WORK_STARTS_ID", art: "client-dates",
    when: "Three days before the job starts.",
    subject: "We start {projectName} on {startDate}", preview: "What happens first, and when it should be done.",
    body: [h("Work starts {startDate}."), p("Hi {clientFirst}, the crew is ready to go on {projectName}. Here's what to know before the first day."), rows(["First up", "{title}"], ["Expected finish", "{endDate}"]), button("See the schedule", job)],
  },
  {
    id: "client-dates", group: "homeowner", name: "The dates moved", app: "now", env: "LOOPS_TX_DATES_MOVED_ID", art: "client-dates",
    when: "The contractor moves the finish date and taps \"Email\" when Pace offers.",
    subject: "New dates for {projectName}", preview: "The new finish date is {endDate}.",
    body: [h("The schedule has changed."), p("{orgName} moved some dates on {projectName}."), big("{endDate}", "New finish date"), rows(["It was", "{oldDate}"]), button("See the new schedule", job)],
  },
  {
    id: "client-progress", group: "homeowner", name: "This week on your job", app: "now", env: "LOOPS_TX_WEEKLY_UPDATE_ID", art: "client-photos",
    when: "Friday afternoon, if there are new photos or a shared daily log.",
    subject: "This week on {projectName}", preview: "What got done, and what's next.",
    body: [h("Here's how your job is going."), said("{note}", "note"), rows(["Finished", "{doneThisWeek}"], ["Coming next", "{nextUp}"], ["New photos", "{photoCount}"], ["Expected finish", "{endDate}"]), button("Open my page", job)],
  },
  {
    id: "client-message", group: "homeowner", name: "New message", app: "now", env: "LOOPS_TX_CLIENT_MESSAGE_ID", art: "client-chat",
    when: "The contractor writes to the client. Several messages within 15 minutes send one email.",
    subject: "{senderName} sent you a message", preview: "{message}",
    body: [h("{senderName} sent you a message."), said("{message}"), button("Reply", job), small("Your answer is saved with {projectName}, so nothing gets lost in a text thread.")],
  },
  {
    id: "client-final-bill", group: "homeowner", name: "Your final bill", app: "now", env: "LOOPS_TX_BILL_SENT_ID", art: "client-money",
    when: "The contractor sends the last bill.",
    subject: "Your final bill for {projectName}", preview: "Your quote plus the changes you approved. Nothing else.",
    body: [h("Here's your final bill."), p("It's your quote plus the changes you approved. Each line shows where it came from."), big("{amount}", "Total for {projectName}"), rows(["Bill number", "{number}"]), button("See the final bill", job), small("Does something not look right? Reply to this email before you pay.")],
  },
  {
    id: "client-done", group: "homeowner", name: "Your job is finished", app: "now", env: "LOOPS_TX_JOB_DONE_ID", art: "client-done",
    when: "The contractor marks the job as done.",
    subject: "{projectName} is finished", preview: "Your page is yours to keep.",
    body: [h("All done. Enjoy it, {clientFirst}."), p("{projectName} is finished. Thank you for having us in your home."), p("Your page stays open. Come back to it for the photos, warranty papers and what everything cost."), button("Open my page", job), small("Notice something that needs fixing? Reply and {orgName} will take a look.")],
  },
  {
    id: "client-update", group: "homeowner", name: "Any other update", app: "now", env: "LOOPS_TX_PORTAL_UPDATE_ID", art: "client-link",
    when: "The backup. Used for anything that doesn't have its own email.",
    subject: "{subject}", preview: "{body}",
    body: [h("{heading}"), p("{body}"), big("{amount}", "{projectName}", "amount"), button("{ctaLabel}", job), noAccount],
  },

  /* ---------- Job news for contractors ---------- */
  {
    id: "alert-quote-approved", group: "job", name: "Quote approved", app: "now", env: "LOOPS_TX_ALERT_QUOTE_APPROVED_ID", art: "approved",
    when: "A client approves a quote.",
    subject: "You got the job: {projectName}", preview: "Your client approved the quote.",
    body: [h("You got the job."), p("Nice one, {contractorFirst}. Your client approved the quote for {projectName}. The price, date and time are saved with the job."), button("Open the job", "{appUrl}"), small("Good next steps: send the first bill and set your start date.")],
  },
  {
    id: "alert-change-approved", group: "job", name: "Change approved", app: "now", env: "LOOPS_TX_ALERT_CHANGE_APPROVED_ID", art: "approved",
    when: "A client approves a change.",
    subject: "Approved: {detail}", preview: "You can go ahead on {projectName}.",
    body: [h("The change is approved."), p("You can go ahead. The total and finish date for {projectName} are already updated for you and your client."), said("{detail}"), button("Open the job", "{appUrl}")],
  },
  {
    id: "alert-change-declined", group: "job", name: "Change declined", app: "now", env: "LOOPS_TX_ALERT_CHANGE_DECLINED_ID", art: "declined",
    when: "A client says no to a change.",
    subject: "Declined: {detail}", preview: "Hold off on this one.",
    body: [h("Your client said no to this change."), p("Hold off on this work. The price and dates for {projectName} stay as they were."), said("{detail}"), button("Open the job", "{appUrl}"), small("Want to try again? Change the price or the work and send a new one.")],
  },
  {
    id: "alert-answer", group: "job", name: "Your client answered", app: "now", env: "LOOPS_TX_ALERT_DECISION_ANSWERED_ID", art: "answered",
    when: "A client answers a question or picks a finish.",
    subject: "You have an answer on {projectName}", preview: "{answer}",
    body: [h("You have an answer."), p("Your client got back to you on {projectName}."), rows(["You asked", "{detail}"], ["They said", "{answer}"]), button("Open the job", "{appUrl}")],
  },
  {
    id: "alert-message", group: "job", name: "New message from a client", app: "now", env: "LOOPS_TX_ALERT_MESSAGE_ID", art: "message",
    when: "A client writes. Several messages in a row send one email.",
    subject: "New message on {projectName}", preview: "{detail}",
    body: [h("Your client sent a message."), said("{detail}"), button("Reply in Pace", "{appUrl}"), small("Reply there and it stays with the job, where your whole team can find it.")],
  },
  {
    id: "alert-quiet", group: "job", name: "Quote not answered", app: "now", env: "LOOPS_TX_ALERT_QUOTE_QUIET_ID", art: "waiting",
    when: "A quote has been open for five days with no answer.",
    subject: "No answer yet on {projectName}", preview: "Send a friendly reminder in one tap.",
    body: [h("Still no answer on {projectName}."), p("You sent {clientFirst} this quote {daysAgo} days ago. A short reminder often does it."), rows(["Quote", "{amount}"], ["Last opened", "{lastOpened}"]), button("Send a reminder", "{appUrl}")],
  },
  {
    id: "alert-week", group: "job", name: "Your week", app: "now", env: "LOOPS_TX_ALERT_WEEK_ID", art: "week",
    when: "Monday morning.",
    subject: "Your week: {jobCount} on the go", preview: "What's starting, what's due and who you're waiting on.",
    body: [h("Morning, {contractorFirst}. Here's your week."), rows(["Starting", "{starting}"], ["Finishing", "{finishing}"], ["Waiting on clients", "{waiting}"], ["Money due in", "{dueIn}"]), button("Open Pace", app), small("Don't want this on Mondays? Turn it off in Settings, under Preferences.")],
  },
  {
    id: "contractor-alert", group: "job", name: "Any other job news", app: "now", env: "LOOPS_TX_CONTRACTOR_ALERT_ID", art: "message",
    when: "The backup. Used for anything that doesn't have its own email.",
    subject: "{subject}", preview: "Something new on {projectName}.",
    body: [h("There's news on {projectName}."), said("{title}"), button("Open the job", "{appUrl}")],
  },

  /* ---------- Account and team ---------- */
  {
    id: "confirm-email", group: "account", name: "Confirm your email", app: "now", env: "LOOPS_TX_CONFIRM_EMAIL_ID", art: "confirm",
    when: "Someone signs up, or signs in with a code.",
    subject: "{code} is your Pace code", preview: "It works for the next {minutes} minutes.",
    body: [h("Here's your code."), p("Type this into Pace to confirm it's you."), code("{code}"), small("It works for {minutes} minutes. If you didn't ask for it, ignore this email. Never give this code to anyone, even if they say they're from Pace.")],
  },
  {
    id: "reset-password", group: "account", name: "Reset your password", app: "now", env: "LOOPS_TX_RESET_PASSWORD_ID", art: "password",
    when: "Someone forgets their password.",
    subject: "Reset your Pace password", preview: "Pick a new one and you're back in.",
    body: [h("Let's get you back in."), p("Tap the button and pick a new password."), button("Pick a new password", "{resetUrl}"), small("The button works once, for {minutes} minutes. If you didn't ask for this, ignore this email. Your password stays the same.")],
  },
  {
    id: "password-changed", group: "account", name: "Your password changed", app: "now", env: "LOOPS_TX_PASSWORD_CHANGED_ID", art: "locked",
    when: "Right after a password is changed.",
    subject: "Your Pace password was changed", preview: "If this was you, you're all set.",
    body: [h("Your password was changed."), p("If this was you, there's nothing to do."), rows(["When", "{changedAt}"]), p("**If it wasn't you**, reset your password now, then reply to this email so we can help."), button("Reset my password", "{resetUrl}")],
  },
  {
    id: "email-changed", group: "account", name: "Your email changed", app: "next", art: "confirm",
    when: "Someone changes the email they sign in with. Sent to the old address.",
    subject: "Your Pace email was changed", preview: "You now sign in with {newEmail}.",
    body: [h("You have a new sign-in email."), p("From now on, use **{newEmail}** to sign in to Pace."), p("If you didn't change this, reply to this email right away and we'll help you get your account back.")],
  },
  {
    id: "team-invite", group: "account", name: "Join the team", app: "now", env: "LOOPS_TX_TEAM_INVITE_ID", art: "team",
    when: "Someone is invited to a company.",
    subject: "{inviterName} added you to {orgName}", preview: "Join the team on Pace. It takes a minute.",
    body: [h("{inviterName} wants you on the team."), p("{orgName} uses Pace to keep quotes, dates, photos and client messages together. Join and you'll see the same jobs they do."), rows(["Company", "{orgName}"], ["Your role", "{roleLabel}"]), button("Join {orgName}", "{inviteUrl}"), small("This invite works for 14 days. Questions? Reply and it goes to {inviterName}.")],
  },
  {
    id: "team-invite-reminder", group: "account", name: "Your invite ends soon", app: "now", env: "LOOPS_TX_INVITE_REMINDER_ID", art: "team",
    when: "Three days before an unused invite runs out.",
    subject: "Your invite to {orgName} ends {expiresOn}", preview: "One tap to join.",
    body: [h("Your invite ends {expiresOn}."), p("{inviterName} is still saving your spot at {orgName}."), button("Join {orgName}", "{inviteUrl}"), small("Not for you? Ignore this and the invite will end by itself.")],
  },
  {
    id: "team-joined", group: "account", name: "Someone joined", app: "now", env: "LOOPS_TX_TEAM_JOINED_ID", art: "team",
    when: "A teammate accepts an invite. Sent to the person who invited them.",
    subject: "{memberName} joined {orgName}", preview: "They can see your jobs now.",
    body: [h("{memberName} is on the team."), p("They accepted your invite and can open {orgName}'s jobs now."), rows(["Role", "{roleLabel}"], ["People on your team", "{seats}"]), button("See your team", `${app}/settings/team`)],
  },
  {
    id: "account-deleted", group: "account", name: "Your account is deleted", app: "now", env: "LOOPS_TX_ACCOUNT_DELETED_ID", art: "goodbye",
    when: "After someone deletes their account.",
    subject: "Your Pace account is deleted", preview: "Thanks for giving us a try.",
    body: [h("Your account is deleted."), p("You won't get any more emails from us. Thank you for giving Pace a try."), p("If you have a minute, reply and tell us what didn't work. A real person reads every answer."), small("Didn't do this? Reply right away.")],
  },

  /* ---------- Plan and payments ---------- */
  {
    id: "plan-started", group: "plan", name: "Your plan started", app: "next", art: "approved",
    when: "Someone starts paying.",
    subject: "You're on the Pace plan", preview: "Here's what you get.",
    body: [h("You're all set."), p("{orgName} is on the {plan} plan. Unlimited jobs and unlimited client links, for a crew of three."), rows(["Price", "{price}"], ["Next payment", "{nextDate}"]), button("Open Pace", app), small("You can cancel any time in Settings, under Billing and usage.")],
  },
  {
    id: "plan-receipt", group: "plan", name: "Your receipt", app: "next", art: "receipt",
    when: "Each time a payment goes through.",
    subject: "Your Pace receipt: {amount}", preview: "Paid {paidOn}. Thank you.",
    body: [h("Thanks. Here's your receipt."), big("{amount}", "Paid {paidOn}"), rows(["Plan", "{plan}"], ["Covers", "{period}"], ["HST", "{tax}"], ["Card", "ending in {last4}"], ["Receipt number", "{number}"]), button("Download the receipt", "{receiptUrl}")],
  },
  {
    id: "plan-failed", group: "plan", name: "Payment didn't go through", app: "next", art: "card",
    when: "A card is declined.",
    subject: "Your Pace payment didn't go through", preview: "Your jobs are safe. Update your card to keep going.",
    body: [h("Your payment didn't go through."), p("It happens. Usually the card has expired or the bank said no. **Your jobs and client links are still working.**"), rows(["Amount", "{amount}"], ["Card", "ending in {last4}"], ["We'll try again", "{retryOn}"]), button("Update my card", `${app}/settings/billing`)],
  },
  {
    id: "plan-renews", group: "plan", name: "Your year is almost up", app: "next", art: "renew",
    when: "30 days before a yearly plan renews.",
    subject: "Your Pace plan renews {renewsOn}", preview: "Nothing to do if you're staying.",
    body: [h("Your plan renews {renewsOn}."), p("If you're staying, there's nothing to do. We'll use the card you have on file."), rows(["Yearly price", "{amount}"], ["Card", "ending in {last4}"]), button("See my plan", `${app}/settings/billing`), small("Want to stop? Cancel before {renewsOn} and you won't be charged.")],
  },
  {
    id: "plan-cancelled", group: "plan", name: "Your plan is cancelled", app: "next", art: "goodbye",
    when: "Someone cancels.",
    subject: "Your Pace plan is cancelled", preview: "You can use Pace until {endsOn}.",
    body: [h("Your plan is cancelled."), p("You won't be charged again, and everything keeps working until {endsOn}."), p("Before then, save a copy of any quotes and bills you want to keep."), button("Open my jobs", app), small("Changed your mind? Turn your plan back on in Settings.")],
  },
  {
    id: "plan-usage", group: "plan", name: "Assistant almost used up", app: "now", env: "LOOPS_TX_USAGE_ID", art: "usage",
    when: "A company has used 80% of its monthly AI allowance.",
    subject: "You've used {percent} of this month's assistant", preview: "It starts fresh on {resetsOn}.",
    body: [h("You've used {percent} of your assistant this month."), p("That covers questions, quotes by voice, scanned receipts and job drawings. When it runs out, the rest of Pace works as usual."), rows(["Used", "{used} of {limit}"], ["Starts fresh", "{resetsOn}"]), button("See what used it", `${app}/settings/billing`)],
  },

  /* ---------- Getting started ---------- */
  {
    id: "start-welcome", group: "start", name: "Welcome", app: "loops", kind: "news", trigger: "workspace_created", art: "welcome",
    when: "Right after a company is set up.",
    subject: "Welcome to Pace", preview: "Three steps to your first client link.",
    body: [h("Welcome to Pace. Let's get your first job in."), p("Most crews send their first client link within ten minutes. Here's how."), steps(["Add a job", "The address, the client and what they want done."], ["Price it", "Type the lines, or say the work out loud and let Pace write it up."], ["Send the link", "Your client opens it on their phone. They don't sign up for anything."]), button("Add my first job", `${app}/projects/new`), small("Stuck on anything? Reply to this email. A real person answers.")],
  },
  {
    id: "start-first-job", group: "start", name: "Add your first job", app: "loops", kind: "news", trigger: "account_created, no job after 2 days", art: "first-job",
    when: "Two days after signing up, if there's no job yet.",
    subject: "Got a job on the go? Put it in Pace", preview: "It works for jobs you've already started.",
    body: [h("Start with a job you already have."), p("You don't need to wait for a new one. Put in the price you agreed on, mark what's done, and carry on from there."), button("Add a job", `${app}/projects/new`), small("Want us to do it with you? Reply with a good time.")],
  },
  {
    id: "start-first-quote", group: "start", name: "Send your first quote", app: "loops", kind: "news", trigger: "job_created, no quote after 2 days", art: "screen-quote", alt: "A Pace quote for a kitchen, with a price on each line",
    when: "Two days after adding a job, if no quote has been sent.",
    subject: "Price your next job by talking", preview: "Walk the room, say the work, send the quote.",
    body: [h("Don't type the quote. Say it."), p("Walk through the room and say what needs doing. Pace turns it into lines you can price, adds the HST and splits up the payments."), button("Start a quote", `${app}/quotes`), link("How quotes by voice work", `${site}/resources/talk-through-a-quote`)],
  },
  {
    id: "start-changes", group: "start", name: "Get paid for extras", app: "loops", kind: "news", trigger: "quote_sent, after 3 days", art: "screen-change", alt: "A change in Pace with the price, the new total and an Approve button",
    when: "Three days after the first quote is sent.",
    subject: "\"While you're here, could you also...\"", preview: "How to say yes and still get paid for it.",
    body: [h("Get a yes before you do the extra work."), p("Write down the extra, the price and any added days. Your client taps Approve on their phone and Pace saves the date and time."), p("When the last bill comes, nobody has to remember what was said."), button("See how it works", `${site}/resources/how-to-price-change-orders`)],
  },
  {
    id: "start-check-in", group: "start", name: "How's it going?", app: "loops", kind: "news", trigger: "account_created, after 30 days", art: null,
    when: "A month in. Looks like a note from a person, on purpose.",
    subject: "How's Pace working for you?", preview: "One question from us.",
    body: [p("Hi,"), p("You've had Pace for about a month now. What's the one thing that still bugs you?"), p("Reply and tell me. I read every answer, and it decides what we fix next."), p("[YOUR NAME]\nPace, Toronto")],
  },
  {
    id: "start-come-back", group: "start", name: "Come back", app: "loops", kind: "news", trigger: "gone_quiet", art: "come-back",
    when: "No sign-in for 45 days.",
    subject: "Your jobs are still here", preview: "Pick up where you left off.",
    body: [h("Your jobs are right where you left them."), p("If things got busy, start small. Put one job in and send one link."), button("Open Pace", app), small("Prefer some help? Reply and we'll set up a job with you.")],
  },

  /* ---------- Marketing ---------- */
  {
    id: "news-signup", group: "news", name: "Thanks for signing up", app: "loops", kind: "news", trigger: "lead_subscribed", art: "updates",
    when: "Someone leaves their email on the website.",
    subject: "You're on the list", preview: "New features and useful guides. That's it.",
    body: [h("You're on the list."), p("Pace is the renovation app for residential contractors. We'll write when there's something new, or a guide worth your time."), h2("Good ones to start with"), link("Quote checklist: what to check before you send it", `${site}/resources/quote-checklist`), link("How to price a change without losing the client", `${site}/resources/how-to-price-change-orders`), link("What to look at on the final walkthrough", `${site}/resources/final-walkthrough-checklist`), button("See what Pace does", `${site}/product`)],
  },
  {
    id: "demo-booked", group: "news", name: "Demo request received", app: "loops", kind: "news", trigger: "demo_requested", art: "demo",
    when: "Someone asks for a demo.",
    subject: "We got your demo request", preview: "What happens next.",
    body: [h("Thanks. Let's find a time."), p("We'll write back to set up your demo. It takes twenty minutes and it's free."), steps(["Pick a real job", "One you're quoting now works best."], ["Have the details handy", "The address, the work and a rough price."], ["Leave with it set up", "We'll build it together, and you can send your client the link."]), small("In a hurry? Reply with two times that suit you.")],
  },
  {
    id: "demo-after", group: "news", name: "After the demo", app: "hand", kind: "news", trigger: "sent by hand after a demo", art: "screen-approve", alt: "A quote in Pace with three payments and an Approve button",
    when: "The day after a demo.",
    subject: "Thanks for your time yesterday", preview: "Everything you need to start.",
    body: [h("Ready when you are."), p("Thanks for walking us through your job. Here's the short version."), rows(["Price", "$60 a month, or $50 a month paid yearly"], ["Who's covered", "A crew of three"], ["Jobs and clients", "As many as you like"]), button("Start a project", `${site}/sign-up`), small("All prices are in Canadian dollars. Still have a question? Reply to this email.")],
  },
  {
    id: "news-monthly", group: "news", name: "Monthly news", app: "hand", kind: "news", trigger: "campaign", art: "screen-schedule", alt: "The Pace schedule with each part of a kitchen job on a calendar",
    when: "Once a month. Swap in what's new.",
    subject: "New in Pace: one schedule for every job", preview: "Plus receipts you can snap and quotes you can say.",
    body: [h("See every job on one schedule."), p("Drag a bar to move a date. Your client's page updates at the same time, so nobody has to call and ask."), button("Open the schedule", `${app}/schedule`), pic("client-photos", ""), h2("Show the week in photos"), p("Add a few photos on Friday and your client sees how the job is going without asking."), link("Read the guide", `${site}/resources/client-communication-playbook`), pic("receipt", ""), h2("Snap a receipt, know your costs"), p("Take a photo at the counter. Pace reads the store, the total and the tax, and adds it to the job. Only your team sees it."), link("How receipts work", `${site}/resources/scan-receipts-into-job-costs`)],
  },
  {
    id: "news-feature", group: "news", name: "Something new", app: "hand", kind: "news", trigger: "campaign", art: "screen-bill", alt: "A final bill in Pace. Each line says if it came from the quote or an approved change",
    when: "When one big thing launches. Swap in the feature.",
    subject: "The last bill, without the argument", preview: "Every line shows where it came from.",
    body: [h("A final bill your client already agreed to."), p("Pace takes the quote, adds the changes your client approved and writes the last bill for you. Each line says where it came from."), button("See how it works", `${site}/product#billing`)],
  },
  {
    id: "news-guide", group: "news", name: "A useful guide", app: "hand", kind: "news", trigger: "campaign", art: "guide",
    when: "When there's a new guide. Swap in the topic.",
    subject: "Stop the \"what's next?\" calls", preview: "One short update a week does it.",
    body: [h("One update a week stops the \"what's next?\" calls."), p("Clients call when they don't know what's going on. A short note every Friday fixes most of it. Three things to put in it:"), steps(["What got done", "One or two lines, and a photo."], ["What's next", "Say who's coming and when."], ["What you need from them", "One question at a time, with a date."]), button("Read the guide", `${site}/resources/client-communication-playbook`)],
  },
  {
    id: "news-compare", group: "news", name: "Pace next to the others", app: "hand", kind: "news", trigger: "campaign", art: "compare",
    when: "For people looking at other apps.",
    subject: "Picking an app for your crew?", preview: "Pace next to Buildertrend, JobTread and others.",
    body: [h("Picking an app? Here's an honest look."), p("We put Pace next to Buildertrend, JobTread, Contractor Foreman, Houzz Pro and Jobber. You'll see what each one costs, what it does, and when another one is the better pick."), button("Compare them", `${site}/compare`), small("Moving from another app? On the Enterprise plan, we bring your jobs over for you.")],
  },
  {
    id: "news-season", group: "news", name: "Spring is coming", app: "hand", kind: "news", trigger: "campaign", art: "season",
    when: "Late winter. Change the season and send it again in fall.",
    subject: "Spring jobs get booked now", preview: "Be the first quote they open.",
    body: [h("Spring jobs get booked in winter."), p("People are planning decks, kitchens and additions right now. The contractor who sends a clear quote first often gets the call back."), button("Send a quote", `${app}/quotes`), link("Quote checklist: what to check before you send it", `${site}/resources/quote-checklist`)],
  },
  {
    id: "demo-alert", group: "news", name: "New demo request (to us)", app: "now", env: "LOOPS_TX_DEMO_ALERT_ID", art: null,
    when: "Someone asks for a demo. Sent to the Pace team only.",
    subject: "Demo request from {name}", preview: "{company}, crew of {crewSize}",
    body: [h("{name} wants a demo."), rows(["Company", "{company}"], ["Crew", "{crewSize}"], ["Email", "{email}"]), said("{message}", "message"), button("Reply to {name}", "mailto:{email}")],
  },
];

/* What the preview shows, and what Loops falls back to if a value is missing (see `fallbacks`). */
export const samples = {
  orgName: "Northline Renovations", projectName: "Kitchen refresh", clientName: "Maria Alvarez", clientFirst: "Maria", contractorFirst: "Dan", amount: "$47,288.24", portalUrl: "#", appUrl: "#", logoUrl: "logo", replyTo: "",
  number: "INV-1001", dueOn: "January 8", title: "Two extra island outlets", note: "", approvedAt: "December 8, 2:14 PM", deposit: "$14,186 on approval", newTotal: "$47,762.84",
  paidOn: "January 6", paidTotal: "$33,101", balance: "$14,661.84", startDate: "Monday, December 14", endDate: "January 21", oldDate: "January 19", doneThisWeek: "Plumbing and electrical", nextUp: "Cabinets on Tuesday", photoCount: "8",
  senderName: "Dan", message: "Hi Maria, the counters arrived early. OK if we fit them Thursday instead of Friday?", subject: "News about Kitchen refresh", heading: "There's an update on Kitchen refresh.", body: "Northline Renovations added something new to your page. Have a look when you get a minute.", ctaLabel: "Open my page",
  daysAgo: "5", lastOpened: "Yesterday, 8:40 PM", jobCount: "4 jobs", starting: "Basement suite, Tuesday", finishing: "Ensuite, Friday", waiting: "2 quotes, 1 change", dueIn: "$18,915",
  code: "482 913", minutes: "10", resetUrl: "#", changedAt: "December 27, 9:12 AM", newEmail: "dan@example.com", inviterName: "Dan Okafor", roleLabel: "Team member", inviteUrl: "#", expiresOn: "Friday", memberName: "Priya Shah", seats: "3",
  plan: "Pace", price: "$60 CAD a month", nextDate: "January 27", period: "December 27 to January 26", tax: "$7.80", last4: "4242", receiptUrl: "#", retryOn: "December 30", renewsOn: "January 27", endsOn: "January 26", percent: "80%", used: "800", limit: "1,000", resetsOn: "January 1",
  name: "Dan Okafor", company: "Northline Renovations", crewSize: "3", email: "dan@example.com",
};

/** Values that only make sense in one email's preview. */
export const sampleFor = {
  "client-quote-approved": { amount: "$47,288.24" },
  "client-change": { amount: "+$420", note: "1 day later" },
  "client-change-approved": { amount: "+$420", note: "January 22, 1 day later" },
  "client-question": { title: "Which way should the pantry door open?" },
  "client-choose": { title: "backsplash tile", amount: "$1,800" },
  "client-bill": { amount: "$18,915.00", title: "Cabinets installed" },
  "client-bill-reminder": { amount: "$18,915.00" },
  "client-paid": { amount: "$18,915.00", title: "Cabinets installed" },
  "client-start": { title: "Taking out the old kitchen" },
  "client-dates": { endDate: "January 21" },
  "client-progress": { note: "Good week. The pipes and wiring are in and passed inspection, so the walls can close up." },
  "client-final-bill": { amount: "$47,762.84" },
  "client-update": { amount: "" },
  "alert-change-approved": { detail: "Two extra island outlets" },
  "alert-change-declined": { detail: "Heated floor" },
  "alert-answer": { detail: "Which way should the pantry door open?", answer: "Left" },
  "alert-message": { detail: "Thursday works great, thank you!" },
  "contractor-alert": { title: "Quote opened for Kitchen refresh", subject: "Quote opened for Kitchen refresh" },
  "alert-quiet": { amount: "$47,288.24" },
  "plan-receipt": { amount: "$67.80", number: "PACE-0042", paidOn: "December 27" },
  "plan-failed": { amount: "$67.80" },
  "plan-renews": { amount: "$600 CAD" },
  "demo-alert": { message: "We're quoting a kitchen next week and want to try it on that one." },
};
