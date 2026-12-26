import "server-only";
import { allow } from "@/server/limit";
import { siteUrl } from "@/lib/site-url";
import { deleteContact, type LoopsMailingLists, type LoopsPropValue, loopsReady, sendEvent, sendTransactional, splitName, upsertContact } from "./loops";

export type PortalEmailKind =
  | "quote_sent"
  | "change_sent"
  | "decision_requested"
  | "selection_requested"
  | "invoice_sent"
  | "bill_sent"
  | "portal_reminder";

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
  viewer: "Viewer",
};

const PORTAL_LABELS: Record<PortalEmailKind, { kindLabel: string; amountLabel: string; dueLabel: string }> = {
  quote_sent: { kindLabel: "QUOTE READY", amountLabel: "Quote total", dueLabel: "Due" },
  change_sent: { kindLabel: "CHANGE ORDER", amountLabel: "Price difference", dueLabel: "Due" },
  decision_requested: { kindLabel: "DECISION NEEDED", amountLabel: "Amount", dueLabel: "Needed by" },
  selection_requested: { kindLabel: "FINISH SELECTION", amountLabel: "Allowance", dueLabel: "Needed by" },
  invoice_sent: { kindLabel: "INVOICE", amountLabel: "Amount due", dueLabel: "Due" },
  bill_sent: { kindLabel: "FINAL BILL", amountLabel: "Final total", dueLabel: "Due" },
  portal_reminder: { kindLabel: "PROJECT UPDATE", amountLabel: "Amount", dueLabel: "Due" },
};

const ALERT_LABEL: Record<string, string> = {
  quote_approved: "QUOTE APPROVED",
  change_approved: "CHANGE APPROVED",
  change_declined: "CHANGE DECLINED",
  decision_answered: "CLIENT DECISION",
  message: "NEW MESSAGE",
};

function portalTemplateId(kind: PortalEmailKind): string | undefined {
  switch (kind) {
    case "quote_sent":
      return env("LOOPS_TX_QUOTE_SENT_ID") ?? env("LOOPS_TX_PORTAL_UPDATE_ID");
    case "change_sent":
      return env("LOOPS_TX_CHANGE_SENT_ID") ?? env("LOOPS_TX_PORTAL_UPDATE_ID");
    case "decision_requested":
    case "selection_requested":
      return env("LOOPS_TX_DECISION_REQUESTED_ID") ?? env("LOOPS_TX_PORTAL_UPDATE_ID");
    case "invoice_sent":
      return env("LOOPS_TX_INVOICE_SENT_ID") ?? env("LOOPS_TX_PORTAL_UPDATE_ID");
    case "bill_sent":
      return env("LOOPS_TX_BILL_SENT_ID") ?? env("LOOPS_TX_INVOICE_SENT_ID") ?? env("LOOPS_TX_PORTAL_UPDATE_ID");
    case "portal_reminder":
      return env("LOOPS_TX_PORTAL_REMINDER_ID") ?? env("LOOPS_TX_PORTAL_UPDATE_ID");
  }
}

export const contractorAlertReady = () => loopsReady() && Boolean(env("LOOPS_TX_CONTRACTOR_ALERT_ID"));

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
      subject: `${inviterName} invited you to ${orgName} on Pace`,
      inviterName,
      inviterEmail,
      replyTo: inviterEmail,
      orgName,
      role,
      roleLabel: ROLE_LABEL[role] ?? role,
      inviteUrl,
    },
  });
}

/** Sends a client portal update email through Loops. Homeowners are never added to the marketing audience. */
export async function sendClientPortalEmail({
  kind,
  to,
  clientName,
  orgName,
  replyTo,
  projectName,
  subject,
  heading,
  body,
  ctaLabel,
  token,
  amount,
  dueOn,
  idempotencyKey,
}: {
  kind: PortalEmailKind;
  to: string | null | undefined;
  clientName: string;
  orgName: string;
  replyTo?: string | null;
  projectName: string;
  subject: string;
  heading: string;
  body: string;
  ctaLabel: string;
  token: string;
  amount?: string;
  dueOn?: string;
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
      kindLabel: labels.kindLabel,
      amountLabel: labels.amountLabel,
      dueLabel: labels.dueLabel,
      subject,
      heading,
      body,
      ctaLabel,
      portalUrl: clientPortalUrl(token),
      orgName,
      projectName,
      clientName,
      clientFirst: clientName.trim().split(/\s+/)[0] || clientName,
      replyTo: replyTo?.trim() ?? "",
      amount: amount ?? "",
      dueOn: dueOn ?? "",
    },
  });
}

/** Sends an internal activity alert to a contractor owner/admin via Loops. */
export async function sendContractorAlert({
  to,
  contractorName,
  orgName,
  projectName,
  kind,
  title,
  href,
  idempotencyKey,
}: {
  to: string;
  contractorName: string;
  orgName: string;
  projectName: string;
  kind: string;
  title: string;
  href: string;
  idempotencyKey?: string;
}): Promise<boolean> {
  const subject = title.toLowerCase().includes(projectName.toLowerCase()) ? title : `${title} · ${projectName}`;
  return sendTransactional({
    transactionalId: env("LOOPS_TX_CONTRACTOR_ALERT_ID"),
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
        subject: `New Pace demo request from ${name}`,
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
