import type { Metadata, Viewport } from "next";
import { Cinzel, Montserrat } from "next/font/google";
import { ToastProvider } from "@/components/ui/toast";
import "./globals.css";

const fontDisplay = Cinzel({
  subsets: ["latin"],
  variable: "--font-cinzel",
  display: "swap",
});

const fontSans = Montserrat({
  subsets: ["latin"],
  variable: "--font-montserrat",
  display: "swap",
});

export const metadata: Metadata = {
  title: { default: "Marketing-app", template: "%s | Marketing-app" },
  description: "Rekap pengajuan dan evaluasi dana promosi marketing perumahan.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id" className={`${fontDisplay.variable} ${fontSans.variable} h-full`}>
      <body className="min-h-full">
        <ToastProvider>{children}</ToastProvider>
      </body>
    </html>
  );
}
