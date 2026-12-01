import type { ReactNode } from "react";
import { MENU_ADMIN } from "@/lib/admin/menu";
import { MENU_MARKETING } from "@/lib/marketing/menu";
import { wajibRole } from "@/lib/auth/session";
import type { Role } from "@/types";
import { AppShell } from "./app-shell";

/**
 * Membaca sesi (cookie) = konten dinamis. Dengan Cache Components, komponen ini harus
 * dibungkus <Suspense> oleh layout pemakainya.
 */
export async function GerbangRole({ role, children }: { role: Role; children: ReactNode }) {
  const sesi = await wajibRole(role);
  return (
    <AppShell sesi={sesi} menu={role === "admin" ? MENU_ADMIN : MENU_MARKETING} navBawah={role === "marketing"}>
      {children}
    </AppShell>
  );
}
