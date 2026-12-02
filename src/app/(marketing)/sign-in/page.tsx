import type { Metadata } from "next";
import Link from "next/link";
import { EmailCapture } from "@/components/site/email-capture";
import { PageHero } from "@/components/site/page-hero";

export const metadata: Metadata = { title: "Sign in" };

export default function SignInPage() {
  return (
    <PageHero eyebrow="Sign in" title="Contractor accounts are opening soon." lead="Leave your email and we'll send your workspace link as soon as it's ready. Clients never need to sign in; they use the link you send them.">
      <div className="signin">
        <EmailCapture source="sign-in" className="lfoot__form signin__form" />
        <Link className="textlink" href="/demo">Or book a demo</Link>
      </div>
    </PageHero>
  );
}
