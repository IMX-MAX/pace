import "server-only";
import { allow } from "@/server/limit";
import { siteUrl } from "@/lib/site-url";
import { deleteContact, type LoopsMailingLists, type LoopsPropValue, loopsReady, sendEvent, sendTransactional, splitName, upsertContact } from "./loops";

export type PortalEmailKind =
  | "client_link"
  | "quote_reminder"
  | "change_reminder"
  | "quote_sent"
  | "change_sent"
  | "decision_requested"
  | "selection_requested"
  | "invoice_sent"
  | "bill_sent"
  | "quote_updated"
  | "quote_approved"
  | "change_approved"
  | "bill_reminder"
  | "payment_received"
  | "work_starts"
  | "dates_moved"
  | "weekly_update"
  | "message"
  | "job_done";

const env = (name: string) => process.env[name]?.trim() || undefined;

const listFlag = (name: string): LoopsMailingLists | undefined => {
  const id = env(name);
  return id ? { [id]: true } : undefined;
};

/** Public origin for email links, falling back to NEXT_PUBLIC_SITE_URL / production domain. */
export function appOrigin(): string {
  return (env("APP_URL") ?? siteUrl()).replace(/\/+$/, "");
}

export function clientPortalUrl(token: string): string {
  return `${appOrigin()}/p/${token}`;
}

const ROLE_LABEL: Record<string, string> = {
  owner: "Owner",
  admin: "Admin",
  member: "Team member",
  crew: "Crew",
  viewer: "Viewer",
};

/** Only the first set of templates used these. They stay so a workspace still on those keeps sending. */
const PORTAL_LABELS: Partial<Record<PortalEmailKind, { kindLabel: string; amountLabel: string; dueLabel: string }>> = {
  quote_sent: { kindLabel: "QUOTE READY", amountLabel: "Quote total", dueLabel: "Due" },
  change_sent: { kindLabel: "CHANGE ORDER", amountLabel: "Price difference", dueLabel: "Due" },
  decision_requested: { kindLabel: "DECISION NEEDED", amountLabel: "Amount", dueLabel: "Needed by" },
  selection_requested: { kindLabel: "FINISH SELECTION", amountLabel: "Allowance", dueLabel: "Needed by" },
  invoice_sent: { kindLabel: "INVOICE", amountLabel: "Amount due", dueLabel: "Due" },
  bill_sent: { kindLabel: "FINAL BILL", amountLabel: "Final total", dueLabel: "Due" },
  client_link: { kindLabel: "PROJECT UPDATE", amountLabel: "Amount", dueLabel: "Due" },
  quote_reminder: { kindLabel: "QUOTE READY", amountLabel: "Quote total", dueLabel: "Due" },
  change_reminder: { kindLabel: "CHANGE ORDER", amountLabel: "Price difference", dueLabel: "Due" },
};

const ALERT_LABEL: Record<string, string> = {
  quote_approved: "QUOTE APPROVED",
  change_approved: "CHANGE APPROVED",
  change_declined: "CHANGE DECLINED",
  decision_answered: "CLIENT DECISION",
  message: "NEW MESSAGE",
  mention: "YOU WERE TAGGED",
};

/** Each email has its own design, then an older shared one, then the general update. Names match emails/catalog.mjs. */
const PORTAL_TEMPLATES: Record<PortalEmailKind, string[]> = {
  client_link: ["LOOPS_TX_CLIENT_LINK_ID", "LOOPS_TX_PORTAL_REMINDER_ID"],
  quote_sent: ["LOOPS_TX_QUOTE_SENT_ID"],
  quote_reminder: ["LOOPS_TX_QUOTE_REMINDER_ID", "LOOPS_TX_PORTAL_REMINDER_ID"],
  change_sent: ["LOOPS_TX_CHANGE_SENT_ID"],
  change_reminder: ["LOOPS_TX_CHANGE_REMINDER_ID", "LOOPS_TX_PORTAL_REMINDER_ID"],
  decision_requested: ["LOOPS_TX_DECISION_REQUESTED_ID"],
  selection_requested: ["LOOPS_TX_SELECTION_REQUESTED_ID"],
  invoice_sent: ["LOOPS_TX_INVOICE_SENT_ID"],
  bill_sent: ["LOOPS_TX_BILL_SENT_ID"],
  quote_updated: ["LOOPS_TX_QUOTE_UPDATED_ID", "LOOPS_TX_QUOTE_SENT_ID"],
  quote_approved: ["LOOPS_TX_QUOTE_COPY_ID"],
  change_approved: ["LOOPS_TX_CHANGE_COPY_ID"],
  bill_reminder: ["LOOPS_TX_BILL_REMINDER_ID"],
  payment_received: ["LOOPS_TX_PAYMENT_RECEIVED_ID"],
  work_starts: ["LOOPS_TX_WORK_STARTS_ID"],
  dates_moved: ["LOOPS_TX_DATES_MOVED_ID"],
  weekly_update: ["LOOPS_TX_WEEKLY_UPDATE_ID"],
  message: ["LOOPS_TX_CLIENT_MESSAGE_ID"],
  job_done: ["LOOPS_TX_JOB_DONE_ID"],
};

const firstSet = (names: string[]) => names.map(env).find(Boolean);
/** Only the first kinds have words for the general update; the rest wait for their own design. */
const portalTemplateId = (kind: PortalEmailKind) => firstSet([...PORTAL_TEMPLATES[kind], ...(PORTAL_LABELS[kind] ? ["LOOPS_TX_PORTAL_UPDATE_ID"] : [])]);
export const portalEmailReady = (kind: PortalEmailKind) => loopsReady() && Boolean(portalTemplateId(kind));
const alertTemplateId = (kind: string) => firstSet([`LOOPS_TX_ALERT_${kind.toUpperCase()}_ID`, "LOOPS_TX_CONTRACTOR_ALERT_ID"]);

export type EmailOrg = { id: string; name: string; logoType: string | null; updatedAt: Date };

/** Mail apps don't show SVG pictures, so those companies go by name alone. */
const logoUrl = (org: EmailOrg) => (org.logoType && org.logoType !== "image/svg+xml" ? `${appOrigin()}/api/logo/${org.id}?v=${org.updatedAt.getTime()}` : "");

export const contractorAlertReady = () => loopsReady() && Object.keys(ALERT_LABEL).some(alertTemplateId);

/** Sends a team invitation email through Loops without adding the invitee to the marketing audience. */
export async function sendTeamInvite({
  to,
  inviterName,
  inviterEmail,
  orgName,
  role,
  inviteUrl,
}: {
  to: string;
  inviterName: string;
  inviterEmail: string;
  orgName: string;
  role: string;
  inviteUrl: string;
}): Promise<boolean> {
  return sendTransactional({
    transactionalId: env("LOOPS_TX_TEAM_INVITE_ID"),
    email: to,
    addToAudience: false,
    dataVariables: {
      subject: `${inviterName} added you to ${orgName}`,
      inviterName,
      inviterEmail,
      replyTo: inviterEmail,
      orgName,
      role,
      roleLabel: roleLabel(role),
      inviteUrl,
    },
  });
}

/** Sends a client portal update email through Loops. Homeowners are never added to the marketing audience. */
export async function sendClientPortalEmail({
  kind,
  to,
  clientName,
  org,
  replyTo,
  projectName,
  subject,
  heading,
  body,
  ctaLabel,
  title,
  number,
  note,
  token,
  amount,
  dueOn,
  details,
  idempotencyKey,
}: {
  kind: PortalEmailKind;
  to: string | null | undefined;
  clientName: string;
  org: EmailOrg;
  replyTo?: string | null;
  projectName: string;
  subject?: string;
  heading?: string;
  body?: string;
  ctaLabel?: string;
  title?: string;
  number?: string;
  note?: string;
  token: string;
  amount?: string;
  dueOn?: string;
  /** What only this kind of email shows, like the old total. */
  details?: Record<string, string>;
  idempotencyKey?: string;
}): Promise<boolean> {
  const email = to?.trim();
  if (!email) return false;
  // Past this the client still sees everything on their link; it just stops filling their inbox.
  if (!allow(`client-email:${token}`, 20, 60)) return false;
  const labels = PORTAL_LABELS[kind];
  return sendTransactional({
    transactionalId: portalTemplateId(kind),
    email,
    addToAudience: false,
    idempotencyKey,
    dataVariables: {
      kind,
      kindLabel: labels?.kindLabel ?? "",
      amountLabel: labels?.amountLabel ?? "",
      dueLabel: labels?.dueLabel ?? "",
      subject: subject ?? "",
      heading: heading ?? "",
      body: body ?? "",
      ctaLabel: ctaLabel ?? "",
      portalUrl: clientPortalUrl(token),
      orgName: org.name,
      logoUrl: logoUrl(org),
      title: title ?? "",
      number: number ?? "",
      note: note ?? "",
      projectName,
      clientName,
      clientFirst: clientName.trim().split(/\s+/)[0] || clientName,
      replyTo: replyTo?.trim() ?? "",
      amount: amount ?? "",
      dueOn: dueOn ?? "",
      ...details,
    },
  });
}

/** Emails about someone's own Pace account or team. One template each, named in emails/catalog.mjs. */
const ACCOUNT_TEMPLATES = {
  quote_quiet: "LOOPS_TX_ALERT_QUOTE_QUIET_ID",
  week: "LOOPS_TX_ALERT_WEEK_ID",
  confirm_email: "LOOPS_TX_CONFIRM_EMAIL_ID",
  reset_password: "LOOPS_TX_RESET_PASSWORD_ID",
  password_changed: "LOOPS_TX_PASSWORD_CHANGED_ID",
  invite_reminder: "LOOPS_TX_INVITE_REMINDER_ID",
  team_joined: "LOOPS_TX_TEAM_JOINED_ID",
  account_deleted: "LOOPS_TX_ACCOUNT_DELETED_ID",
  usage: "LOOPS_TX_USAGE_ID",
} as const;

export async function sendAccountEmail(kind: keyof typeof ACCOUNT_TEMPLATES, to: string, details: Record<string, string> = {}, idempotencyKey?: string): Promise<boolean> {
  return sendTransactional({ transactionalId: env(ACCOUNT_TEMPLATES[kind]), email: to, addToAudience: false, dataVariables: details, idempotencyKey });
}

export const roleLabel = (role: string) => ROLE_LABEL[role] ?? role;

/** Sends an internal activity alert to a contractor owner/admin via Loops. */
export async function sendContractorAlert({
  to,
  contractorName,
  orgName,
  projectName,
  kind,
  title,
  detail,
  answer,
  href,
  idempotencyKey,
}: {
  to: string;
  contractorName: string;
  orgName: string;
  projectName: string;
  kind: string;
  title: string;
  detail?: string;
  answer?: string;
  href: string;
  idempotencyKey?: string;
}): Promise<boolean> {
  const subject = title.toLowerCase().includes(projectName.toLowerCase()) ? title : `${title} · ${projectName}`;
  return sendTransactional({
    transactionalId: alertTemplateId(kind),
    email: to,
    addToAudience: false,
    idempotencyKey,
    dataVariables: {
      subject,
      contractorName,
      contractorFirst: contractorName.trim().split(/\s+/)[0] || contractorName,
      orgName,
      projectName,
      kind,
      kindLabel: ALERT_LABEL[kind] ?? "PROJECT ACTIVITY",
      title,
      detail: detail ?? title,
      answer: answer ?? "",
      appUrl: `${appOrigin()}${href}`,
    },
  });
}

/** Syncs a marketing updates subscriber and fires `lead_subscribed` for Loops workflows. */
export async function syncMarketingLead({ email, source }: { email: string; source: string }): Promise<boolean> {
  return sendEvent({
    email,
    eventName: "lead_subscribed",
    eventProperties: { source },
    contactProperties: { source, userGroup: "lead" },
    mailingLists: listFlag("LOOPS_LIST_UPDATES_ID"),
  });
}

/** Syncs a demo request contact, triggers `demo_requested`, and optionally sends an internal alert. */
export async function syncDemoRequest({
  name,
  email,
  company,
  crewSize,
  message,
}: {
  name: string;
  email: string;
  company?: string | null;
  crewSize?: string | null;
  message?: string | null;
}): Promise<boolean> {
  const synced = await sendEvent({
    email,
    eventName: "demo_requested",
    eventProperties: {
      company: company ?? "",
      crewSize: crewSize ?? "",
      message: message ?? "",
    },
    contactProperties: {
      ...splitName(name),
      source: "demo",
      userGroup: "demo",
      company: company ?? undefined,
      crewSize: crewSize ?? undefined,
    },
    mailingLists: listFlag("LOOPS_LIST_DEMO_ID"),
  });
  const notifyTx = env("LOOPS_TX_DEMO_ALERT_ID");
  const notifyTo = env("LOOPS_INTERNAL_NOTIFY_EMAIL");
  if (notifyTx && notifyTo) {
    await sendTransactional({
      transactionalId: notifyTx,
      email: notifyTo,
      addToAudience: false,
      dataVariables: {
        subject: `Demo request from ${name}`,
        name,
        email,
        replyTo: email,
        company: company ?? "",
        crewSize: crewSize ?? "",
        message: message ?? "",
      },
    });
  }
  return synced;
}

/** Syncs a contractor contact to Loops and optionally fires a lifecycle event in the same call. */
export async function syncContractor({
  userId,
  email,
  name,
  orgId,
  company,
  trade,
  city,
  role,
  source,
  eventName,
  eventProperties,
  contactProperties,
}: {
  userId?: string;
  email: string;
  name?: string;
  orgId?: string;
  company?: string;
  trade?: string;
  city?: string;
  role?: string;
  source?: string;
  eventName?: string;
  eventProperties?: Record<string, LoopsPropValue | undefined | null>;
  contactProperties?: Record<string, LoopsPropValue | undefined | null>;
}): Promise<boolean> {
  const mailingLists = listFlag("LOOPS_LIST_CONTRACTORS_ID");
  const names = splitName(name);
  if (eventName) {
    return sendEvent({
      userId,
      email,
      eventName,
      eventProperties,
      contactProperties: {
        ...names,
        userGroup: "contractor",
        source,
        company,
        trade,
        city,
        role,
        orgId,
        ...contactProperties,
      },
      mailingLists,
    });
  }
  return upsertContact({
    userId,
    email,
    ...names,
    userGroup: "contractor",
    source,
    mailingLists,
    properties: {
      company,
      trade,
      city,
      role,
      orgId,
      ...contactProperties,
    },
  });
}

/** Removes a contractor contact from Loops upon account deletion. */
export async function removeContractor({ userId, email }: { userId?: string; email?: string }): Promise<boolean> {
  const id = userId?.trim();
  if (id) return deleteContact({ userId: id });
  const addr = email?.trim();
  if (addr) return deleteContact({ email: addr });
  return false;
}
