"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ClipboardCheck, LayoutDashboard, Menu, Table2, User, Users, Wallet, X } from "lucide-react";
import { cn } from "@/lib/utils/cn";

const IKON = {
  dashboard: LayoutDashboard,
  summary: Table2,
  akun: Users,
  pengajuan: Wallet,
  evaluasi: ClipboardCheck,
  profil: User,
} as const;

export type ItemMenu = {
  href: string;
  label: string;
  ikon: keyof typeof IKON;
  /** true = hanya aktif jika alamat persis sama (untuk Dashboard). */
  tepat?: boolean;
};

function sedangAktif(pathname: string, item: ItemMenu): boolean {
  if (item.tepat) return pathname === item.href;
  return pathname === item.href || pathname.startsWith(`${item.href}/`);
}

function DaftarMenu({ items, onPilih }: { items: ItemMenu[]; onPilih?: () => void }) {
  const pathname = usePathname();
  return (
    <nav aria-label="Menu utama" className="space-y-1 p-3">
      {items.map((item) => {
        const Ikon = IKON[item.ikon];
        const aktif = sedangAktif(pathname, item);
        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={onPilih}
            aria-current={aktif ? "page" : undefined}
            className={cn(
              "flex min-h-11 items-center gap-3 rounded-xl px-3 text-sm font-semibold transition",
              aktif ? "bg-white/10 text-gold" : "text-mist hover:bg-white/5 hover:text-white",
            )}
          >
            <Ikon className="h-5 w-5 shrink-0" aria-hidden />
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}

/** Sidebar tetap untuk layar lebar. */
export function NavSamping({ items }: { items: ItemMenu[] }) {
  return (
    <aside className="hidden w-60 shrink-0 border-t border-white/10 bg-navy md:block">
      <DaftarMenu items={items} />
    </aside>
  );
}

/** Tombol menu + panel geser untuk HP. */
export function NavSeluler({ items }: { items: ItemMenu[] }) {
  const [buka, setBuka] = useState(false);

  useEffect(() => {
    if (!buka) return;
    const tekan = (e: KeyboardEvent) => e.key === "Escape" && setBuka(false);
    document.addEventListener("keydown", tekan);
    return () => document.removeEventListener("keydown", tekan);
  }, [buka]);

  return (
    <div className="md:hidden">
      <button
        type="button"
        onClick={() => setBuka(true)}
        aria-label="Buka menu"
        aria-expanded={buka}
        className="flex h-11 w-11 items-center justify-center rounded-full text-white hover:bg-white/10"
      >
        <Menu className="h-6 w-6" aria-hidden />
      </button>
      {buka ? (
        <div className="fixed inset-0 z-50">
          <div className="absolute inset-0 bg-navy/60" onClick={() => setBuka(false)} aria-hidden />
          <div role="dialog" aria-modal="true" aria-label="Menu" className="relative h-full w-72 max-w-[85vw] bg-navy shadow-pop">
            <div className="flex items-center justify-between p-3 pl-5 text-xs font-semibold uppercase tracking-[0.2em] text-mist">
              Menu
              <button
                type="button"
                onClick={() => setBuka(false)}
                aria-label="Tutup menu"
                className="flex h-11 w-11 items-center justify-center rounded-full text-white hover:bg-white/10"
              >
                <X className="h-5 w-5" aria-hidden />
              </button>
            </div>
            <DaftarMenu items={items} onPilih={() => setBuka(false)} />
          </div>
        </div>
      ) : null}
    </div>
  );
}

/** Navigasi bawah untuk HP (marketing): lima menu, target sentuh tinggi 56 px. Disembunyikan di layar lebar. */
export function NavBawah({ items }: { items: ItemMenu[] }) {
  const pathname = usePathname();
  return (
    <nav
      aria-label="Menu utama"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-white/10 bg-navy pb-[env(safe-area-inset-bottom)] md:hidden"
    >
      <ul className="mx-auto grid max-w-xl" style={{ gridTemplateColumns: `repeat(${items.length}, minmax(0, 1fr))` }}>
        {items.map((item) => {
          const Ikon = IKON[item.ikon];
          const aktif = sedangAktif(pathname, item);
          return (
            <li key={item.href}>
              <Link
                href={item.href}
                aria-current={aktif ? "page" : undefined}
                className={cn(
                  "flex min-h-14 flex-col items-center justify-center gap-0.5 px-1 text-[11px] font-semibold transition",
                  aktif ? "text-gold" : "text-mist hover:text-white",
                )}
              >
                <Ikon className="h-5 w-5" aria-hidden />
                <span className="max-w-full truncate">{item.label}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
