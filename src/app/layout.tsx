import type { Metadata, Viewport } from "next";
import { FormGuard } from "@/components/ui/form-guard";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000"),
  title: { default: "Pace · The shared project record for renovation contractors", template: "%s · Pace" },
  description:
    "Quote, track progress, approve changes and bill, all in one link your client opens without an account.",
  icons: { icon: "/pace-mark.svg" },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f3f3f3" },
    { media: "(prefers-color-scheme: dark)", color: "#202020" },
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
