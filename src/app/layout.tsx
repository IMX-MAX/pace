import type { Metadata, Viewport } from "next";
import { FormGuard } from "@/components/ui/form-guard";
import { siteUrl } from "@/lib/site-url";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl()),
  title: { default: "Pace · Every job, on record.", template: "%s · Pace" },
  description:
    "The shared project record for renovation contractors and their clients. Quotes, approvals, photos and receipts in one place.",
  icons: { icon: "/brand/icon.svg" },
  /* The preview image is src/app/opengraph-image.png, made by scripts/og-card.mjs. */
  openGraph: { type: "website", siteName: "Pace", locale: "en_CA" },
  twitter: { card: "summary_large_image" },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f2f2ef" },
    { media: "(prefers-color-scheme: dark)", color: "#191918" },
  ],
};

/* Runs before paint so the saved theme never flashes. */
const themeScript = `(()=>{try{const p=localStorage.getItem("pace-theme")||"system";const d=p==="dark"||(p==="system"&&matchMedia("(prefers-color-scheme: dark)").matches);document.documentElement.classList.toggle("dark",d)}catch(e){}})()`;

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body className="pace antialiased body-fade-in">
        <FormGuard />
        {children}
      </body>
    </html>
  );
}
