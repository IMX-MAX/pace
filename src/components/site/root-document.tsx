import type { Metadata, Viewport } from "next";
import { FormGuard } from "@/components/ui/form-guard";
import { siteUrl } from "@/lib/site-url";
import "@/app/globals.css";

export const siteMetadata: Metadata = {
  metadataBase: new URL(siteUrl()),
  title: { default: "Pace · Every job, on record.", template: "%s · Pace" },
  description: "The renovation app for residential contractors.",
  icons: { icon: "/brand/icon.svg" },
  /* The preview image is opengraph-image.png beside each root layout, made by scripts/og-card.mjs. */
  openGraph: { type: "website", siteName: "Pace", locale: "en_CA" },
  twitter: { card: "summary_large_image" },
};

export const siteViewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f2f2ef" },
    { media: "(prefers-color-scheme: dark)", color: "#191918" },
  ],
};

/* Runs before paint so the saved theme never flashes. Paper is always light, so dark mode steps aside while printing. */
const themeScript = `(()=>{try{const p=localStorage.getItem("pace-theme")||"system";const d=p==="dark"||(p==="system"&&matchMedia("(prefers-color-scheme: dark)").matches);document.documentElement.classList.toggle("dark",d)}catch(e){}let k=false;addEventListener("beforeprint",()=>{k=document.documentElement.classList.contains("dark");document.documentElement.classList.remove("dark")});addEventListener("afterprint",()=>{if(k)document.documentElement.classList.add("dark")})})()`;

/** The page around every page. Both root layouts use it: src/app/(marketing) and src/app/(inside). */
export function RootDocument({ nonce, children }: { nonce?: string; children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        {/* Browsers hide a nonce once it's been used, so the two sides never match. */}
        <script nonce={nonce} suppressHydrationWarning dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body className="pace antialiased body-fade-in">
        <FormGuard />
        {children}
      </body>
    </html>
  );
}
