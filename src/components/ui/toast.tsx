"use client";

import { createContext, useCallback, useContext, useMemo, useRef, useState, type ReactNode } from "react";
import { CheckCircle2, Info, X, XCircle } from "lucide-react";
import { cn } from "@/lib/utils/cn";

type JenisToast = "sukses" | "gagal" | "info";
type ItemToast = { id: number; jenis: JenisToast; pesan: string };

type ToastApi = {
  sukses: (pesan: string) => void;
  gagal: (pesan: string) => void;
  info: (pesan: string) => void;
};

const ToastContext = createContext<ToastApi | null>(null);

const DURASI_MS = 4500;

const gaya: Record<JenisToast, { kelas: string; ikon: ReactNode }> = {
  sukses: { kelas: "border-success/40", ikon: <CheckCircle2 className="h-5 w-5 text-success" /> },
  gagal: { kelas: "border-crimson/40", ikon: <XCircle className="h-5 w-5 text-crimson" /> },
  info: { kelas: "border-navy/20", ikon: <Info className="h-5 w-5 text-navy-500" /> },
};

export function ToastProvider({ children }: { children: ReactNode }) {
  const [daftar, setDaftar] = useState<ItemToast[]>([]);
  const penghitung = useRef(0);

  const hapus = useCallback((id: number) => setDaftar((d) => d.filter((t) => t.id !== id)), []);

  const tambah = useCallback(
    (jenis: JenisToast, pesan: string) => {
      const id = ++penghitung.current;
      setDaftar((d) => [...d.slice(-3), { id, jenis, pesan }]);
      setTimeout(() => hapus(id), DURASI_MS);
    },
    [hapus],
  );

  const api = useMemo<ToastApi>(
    () => ({
      sukses: (p) => tambah("sukses", p),
      gagal: (p) => tambah("gagal", p),
      info: (p) => tambah("info", p),
    }),
    [tambah],
  );

  return (
    <ToastContext.Provider value={api}>
      {children}
      {/* bottom-24 di HP agar tidak menimpa navigasi bawah marketing */}
      <div aria-live="polite" className="pointer-events-none fixed inset-x-0 bottom-24 z-[60] flex flex-col items-center gap-2 px-4 md:inset-x-auto md:bottom-6 md:right-6 md:items-end">
        {daftar.map((t) => (
          <ItemToastView key={t.id} item={t} onTutup={() => hapus(t.id)} />
        ))}
      </div>
    </ToastContext.Provider>
  );
}

function ItemToastView({ item, onTutup }: { item: ItemToast; onTutup: () => void }) {
  const g = gaya[item.jenis];

  return (
    <div
      role={item.jenis === "gagal" ? "alert" : "status"}
      className={cn(
        "pointer-events-auto flex w-full max-w-sm animate-toast-in items-start gap-3 rounded-2xl border bg-surface p-4 text-sm shadow-pop",
        g.kelas,
      )}
    >
      <span className="mt-0.5 shrink-0">{g.ikon}</span>
      <p className="flex-1 text-navy">{item.pesan}</p>
      <button type="button" onClick={onTutup} aria-label="Tutup pesan" className="-m-2 flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-muted hover:text-navy">
        <X className="h-4 w-4" />
      </button>
    </div>
  );
}

/** Pemakaian: const toast = useToast(); toast.sukses("Data tersimpan"); */
export function useToast(): ToastApi {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error("useToast harus dipakai di dalam <ToastProvider>.");
  return ctx;
}
