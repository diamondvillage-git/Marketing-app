import { Suspense, type ReactNode } from "react";
import type { Metadata } from "next";
import { GerbangRole } from "@/components/layout/gerbang-role";
import { LayarMemuat } from "@/components/layout/layar-memuat";

export const metadata: Metadata = {
  title: { default: "Marketing", template: "%s | Marketing | Marketing-app" },
  robots: { index: false, follow: false },
};

export default function MarketingLayout({ children }: { children: ReactNode }) {
  return (
    <Suspense fallback={<LayarMemuat />}>
      <GerbangRole role="marketing">{children}</GerbangRole>
    </Suspense>
  );
}
