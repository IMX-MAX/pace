import type { Metadata } from "next";
import Link from "next/link";
import { LegalPage, type LegalSection } from "@/components/site/legal-page";

export const metadata: Metadata = { title: "Terms and conditions", description: "The agreement between you and Pace when you use the app, the website or a client link." };

const sections: LegalSection[] = [
  {
    title: "The agreement",
    body: (
      <>
        <p>These terms are an agreement between you and Pace Labs Inc. (“Pace”, “we”, “us”). They apply when you create an account, use this website, or open a client link. If you don’t agree with them, please don’t use Pace.</p>
        <p>If you use Pace for a company, you confirm that you are allowed to accept these terms for it.</p>
      </>
    ),
  },
  {
    title: "Your account",
    body: <p>You must be old enough to form a contract where you live, and the details you give us must be accurate. Keep your password to yourself. You are responsible for what happens in your account and for the teammates you invite to it.</p>,
  },
  {
    title: "Your content",
    body: (
      <>
        <p>Your quotes, photos, messages, receipts and other content stay yours. You give us permission to store, copy and display them only as needed to run Pace for you and the people you share them with.</p>
        <p>You are responsible for having the right to upload what you add, including personal details about your clients. Our <Link href="/privacy">privacy policy</Link> explains how we handle that information.</p>
      </>
    ),
  },
  {
    title: "Client links and approvals",
    body: (
      <>
        <p>Anyone with a client link can open the project and respond to what is waiting there. Pace records the decision and the time. It does not verify who was holding the phone.</p>
        <p>Contractors should send links only to the right people. Clients should not approve something they don’t have the authority to approve.</p>
        <p>A signature drawn or typed on a client link is meant to stand for the client’s agreement. Pace keeps the signature with a copy of what was signed. Your own terms, and whether an electronic signature is enough for a particular contract, are up to you and your client.</p>
      </>
    ),
  },
  {
    title: "Your jobs are between you and your client",
    body: (
      <>
        <p>Pace keeps the record. It is not a party to any renovation contract, and it does not supervise work, hold deposits, guarantee payment or settle disputes.</p>
        <p>Totals, taxes, templates and guides are there to help. They are not legal, tax or accounting advice. Check quotes, bills and scanned receipts before you rely on them, and make sure your contracts meet the rules where you work.</p>
      </>
    ),
  },
  {
    title: "Plans and payment",
    body: (
      <>
        <p>Current prices are on the <Link href="/pricing">pricing page</Link>. Client links are free for clients.</p>
        <p>We will only charge you after you choose a plan and add a payment method. If a price changes, we will tell you before it applies to your next billing period.</p>
      </>
    ),
  },
  {
    title: "Cancelling",
    body: (
      <>
        <p>You can cancel at any time. A monthly plan ends at the end of the month and an annual plan ends at the end of the year. You can export your workspace before you go, and delete it from settings.</p>
        <p>We may suspend or close an account that breaks these terms, puts others at risk, or that the law requires us to close. Where we reasonably can, we will give notice and time to export.</p>
      </>
    ),
  },
  {
    title: "Fair use",
    body: (
      <>
        <p>Please don’t:</p>
        <ul>
          <li>break the law, mislead a client, or upload content you have no right to share</li>
          <li>try to open another company’s workspace or guess client links</li>
          <li>disrupt the service, get around its limits, or send malware or spam through it</li>
          <li>resell Pace or copy it to build a competing product</li>
        </ul>
      </>
    ),
  },
  {
    title: "The service",
    body: <p>We work to keep Pace available and accurate, but we don’t promise that it will never be interrupted or contain an error. Features may change. Pace, its name and its design belong to us, and these terms don’t transfer any of them to you.</p>,
  },
  {
    title: "Warranties and liability",
    body: (
      <>
        <p>To the extent the law allows, Pace is provided “as is”, without warranties of any kind. We are not liable for indirect or consequential losses, or for lost profit, revenue or data.</p>
        <p>To the same extent, our total liability for any claim is limited to what you paid us in the twelve months before it arose. Nothing in these terms limits rights that the law does not allow to be limited, including rights you have as a consumer.</p>
      </>
    ),
  },
  {
    title: "Governing law",
    body: <p>These terms are governed by the laws of Ontario and the federal laws of Canada that apply there. Disputes go to the courts of Ontario, unless the law where you live gives you the right to bring them elsewhere.</p>,
  },
  {
    title: "Changes and contact",
    body: (
      <>
        <p>If we change these terms we will update the date and version at the top. If a change is significant, we will tell account owners before it takes effect.</p>
        <p>
          Questions? Write to us through the <Link href="/demo">contact form</Link>.
        </p>
      </>
    ),
  },
];

export default function TermsPage() {
  return <LegalPage title="Terms and Conditions" effective="December 27, 2026" version="2026-12-27" sections={sections} />;
}
