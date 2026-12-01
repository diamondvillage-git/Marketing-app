import type { ReactNode } from "react";
import type { SesiPengguna } from "@/lib/auth/session";
import { Logo } from "./logo";
import { NavBawah, NavSamping, NavSeluler, type ItemMenu } from "./nav-menu";
import { TombolKeluar } from "./tombol-keluar";

/**
 * Kerangka halaman terlindungi: header navy + (opsional) sidebar + area isi.
 * Admin: sidebar di desktop, menu geser di HP. Marketing: navigasi bawah ditambahkan di Tahap 4.
 */
export function AppShell({
  sesi,
  menu,
  navBawah = false,
  children,
}: {
  sesi: SesiPengguna;
  menu?: ItemMenu[];
  /** true = menu tampil sebagai navigasi bawah di HP (marketing), bukan menu geser. */
  navBawah?: boolean;
  children: ReactNode;
}) {
  const label = sesi.role === "admin" ? "Admin" : "Marketing";

  return (
    <div className="flex min-h-screen flex-col">
      <header className="bg-navy text-white">
        <div className="flex w-full items-center justify-between gap-3 px-4 py-3">
          <div className="flex min-w-0 items-center gap-2">
            {menu && !navBawah ? <NavSeluler items={menu} /> : null}
            <Logo gelap />
            <span className="hidden h-5 w-px bg-white/20 sm:block" aria-hidden />
            <span className="hidden text-xs font-semibold uppercase tracking-[0.2em] text-mist sm:block">{label}</span>
          </div>
          <div className="flex min-w-0 items-center gap-3">
            <div className="min-w-0 text-right leading-tight">
              <p className="max-w-[40vw] truncate text-sm font-semibold sm:max-w-[16rem]">{sesi.nama_marketing}</p>
              <p className="max-w-[40vw] truncate text-xs text-mist sm:max-w-[16rem]">@{sesi.username}</p>
            </div>
            <TombolKeluar />
          </div>
        </div>
      </header>
      <div className="flex flex-1">
        {menu ? <NavSamping items={menu} /> : null}
        <main className={`min-w-0 flex-1 px-4 py-6 md:px-8 md:py-8 ${navBawah ? "pb-24 md:pb-8" : ""}`}>
          <div className="mx-auto w-full max-w-6xl">{children}</div>
        </main>
      </div>
      {menu && navBawah ? <NavBawah items={menu} /> : null}
    </div>
  );
}
