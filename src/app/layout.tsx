import type { Metadata } from "next";
import { Suspense } from "react";
import { Inter } from "next/font/google";
import { ThemeProvider } from "next-themes";
import SavedJobsSync from "@/components/jobs/SavedJobsSync";
import AppRail from "@/components/layout/AppRail";
import { RAIL_SCRIPT } from "@/lib/account/rail";
import { ANNOUNCEMENT_SCRIPT } from "@/lib/announcement";
import { DATA_SAVER_SCRIPT } from "@/lib/data-saver-script";
import "./globals.css";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });

export const metadata: Metadata = {
  title: "Job Space by PW Skills",
  description: "Jobs that hire on proof. Qualify once.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className={`${inter.variable} antialiased`}>
        <script
          dangerouslySetInnerHTML={{
            __html: DATA_SAVER_SCRIPT + RAIL_SCRIPT + ANNOUNCEMENT_SCRIPT,
          }}
        />
        <ThemeProvider
          attribute="class"
          defaultTheme="light"
          enableSystem={false}
          storageKey="jobspace-theme"
        >
          <Suspense fallback={null}>
            <AppRail />
          </Suspense>
          <div className="app-content">{children}</div>
          <SavedJobsSync />
        </ThemeProvider>
      </body>
    </html>
  );
}
