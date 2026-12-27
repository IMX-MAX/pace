import type { Metadata } from "next";
import Link from "next/link";
import { LegalPage, type LegalSection } from "@/components/site/legal-page";

export const metadata: Metadata = { title: "Privacy policy", description: "What Pace collects, why, who processes it, and how to export or delete it." };

/* Describes what the code does today. Update it when a provider, cookie or stored field changes. */
const sections: LegalSection[] = [
  {
    title: "Who we are and what this covers",
    body: (
      <>
        <p>Pace Labs Inc. (“Pace”, “we”, “us”) runs this website, the Pace app for contractors, and the private links contractors send to their clients. This policy explains what personal information we handle when you use any of them.</p>
        <p>Contractors decide what goes into their jobs, including details about their clients. For that information the contractor is responsible, and we handle it on their behalf. If you are a homeowner with a question about your project, your contractor is usually the right person to ask first.</p>
      </>
    ),
  },
  {
    title: "What we collect",
    body: (
      <>
        <p>We collect what you type, upload or send, plus a small amount of technical information.</p>
        <ul>
          <li><b>Your account.</b> Your name, email and sign-in credentials.</li>
          <li><b>Your company.</b> Its name, trade, city, phone, email, website, logo and brand colour, and the teammates you invite.</li>
          <li><b>Your jobs.</b> Client names, emails and phone numbers, project addresses, quotes, changes, schedules, photos, messages, bills, payments you record, receipts, job costs and notes.</li>
          <li><b>Your crew’s hours.</b> When each person clocks in and out, on which job, their breaks, and the hourly cost you set for them. We don’t track where they are.</li>
          <li><b>Requests to us.</b> What you enter when you book a demo or ask for email updates.</li>
          <li><b>Technical information.</b> Our hosting provider processes details such as your IP address, browser and the pages you request in order to deliver and protect the service.</li>
        </ul>
      </>
    ),
  },
  {
    title: "Client links",
    body: (
      <>
        <p>Clients don’t create an account. Each project has a private link with a long random code, and anyone who has the link can open the page, send messages, and respond to quotes, changes and questions.</p>
        <p>When someone approves or declines from a link, we record the decision and the time. When they sign, we also keep their name, their signature and a copy of what they signed, and you both can see it. Receipts, internal notes, hours and job costs are not included on the client page.</p>
      </>
    ),
  },
  {
    title: "How we use it",
    body: (
      <>
        <p>We use personal information to run Pace: to sign you in, show the right record to the right people, send invitations and notifications, answer you, fix problems, and keep the service secure. If you ask for updates, we use your email to send them.</p>
        <p>We don’t sell personal information, and we don’t use it for advertising.</p>
      </>
    ),
  },
  {
    title: "Who processes it for us",
    body: (
      <>
        <p>We use a few providers to run the service. They process information for us so that we can provide Pace.</p>
        <ul>
          <li><b>Vercel</b> hosts the website and app.</li>
          <li><b>Neon</b> provides the database, sign-in and live messaging.</li>
          <li><b>Mistral AI</b> runs the assistant, voice quotes and receipt scans when you use them, and picks what goes on each job’s banner from its name, address and quote lines. It gets your question and the job details needed to answer it, your voice recording or the words you typed, or the receipt’s image or PDF. We don’t keep voice recordings.</li>
          <li><b>Loops</b> delivers email, including team invitations, client link updates, product updates and marketing campaigns.</li>
        </ul>
        <p>These providers may process information outside your province or country, where different laws apply. We may also disclose information when the law requires it, or as part of a sale or merger of the business.</p>
      </>
    ),
  },
  {
    title: "Cookies and browser storage",
    body: (
      <>
        <p>We use cookies to keep you signed in and to remember a team invitation while you create your account. We use your browser’s storage to remember your light or dark setting and which project messages you have already seen.</p>
        <p>We don’t use advertising cookies or third-party analytics.</p>
      </>
    ),
  },
  {
    title: "How long we keep it",
    body: (
      <>
        <p>We keep your workspace for as long as your account is open. You can delete jobs, clients, photos and receipts yourself. If the last owner deletes their account, the workspace and everything in it is deleted too.</p>
        <p>Deleted information can remain in database backups for a limited time before it is overwritten. We may keep some records longer where the law requires it.</p>
      </>
    ),
  },
  {
    title: "Your choices and rights",
    body: (
      <>
        <p>You can correct your details in settings, download your whole workspace as a ZIP file, and delete your account at any time.</p>
        <p>Depending on where you live, you may also have the right to ask what we hold about you, to have it corrected or deleted, to withdraw consent, or to complain to a privacy regulator. In Canada that is the Office of the Privacy Commissioner of Canada.</p>
      </>
    ),
  },
  {
    title: "Security",
    body: <p>Pages are served over an encrypted connection, workspaces are separated by company, and only signed-in team members can open the private side of a job. No service is perfectly secure, so treat a client link like a key: send it only to the people who should see the project.</p>,
  },
  {
    title: "Children",
    body: <p>Pace is a tool for businesses and their clients. It isn’t meant for children, and we don’t knowingly collect their information.</p>,
  },
  {
    title: "Changes and contact",
    body: (
      <>
        <p>If we change this policy we will update the date and version at the top. If a change is significant, we will tell account owners before it takes effect.</p>
        <p>
          For a privacy question or request, write to us through the <Link href="/demo">contact form</Link> and say that it is about privacy.
        </p>
      </>
    ),
  },
];

export default function PrivacyPage() {
  return <LegalPage title="Privacy Policy" effective="December 27, 2026" version="2026-12-27" sections={sections} />;
}
