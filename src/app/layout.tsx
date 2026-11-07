import type { Metadata } from "next";
import { Inter } from "next/font/google";
import { ThemeProvider } from "next-themes";
import SavedJobsSync from "@/components/jobs/SavedJobsSync";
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
        <ThemeProvider
          attribute="class"
          defaultTheme="light"
          enableSystem={false}
          storageKey="jobspace-theme"
        >
          {children}
          <SavedJobsSync />
        </ThemeProvider>
      </body>
    </html>
  );
}
