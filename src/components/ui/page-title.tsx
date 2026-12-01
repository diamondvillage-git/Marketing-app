import { cn } from "@/lib/utils/cn";

/** Label kecil kapital berjarak lebar dengan garis emas di depannya. */
export function Eyebrow({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <p className={cn("flex items-center gap-3 text-xs font-semibold uppercase tracking-[0.25em] text-gold-text", className)}>
      <span className="h-px w-8 bg-gold-dark" aria-hidden />
      {children}
    </p>
  );
}

type PageTitleProps = {
  /** Label kecil di atas judul (opsional). */
  label?: string;
  judul: string;
  /** Kata kunci yang diberi warna emas, ditampilkan setelah judul. */
  kataKunci?: string;
  deskripsi?: string;
  /** Untuk judul di atas latar navy. */
  gelap?: boolean;
  className?: string;
};

/** Judul halaman: serif kapital klasik dengan kata kunci emas. */
export function PageTitle({ label, judul, kataKunci, deskripsi, gelap, className }: PageTitleProps) {
  return (
    <header className={cn("space-y-2", className)}>
      {label ? <Eyebrow>{label}</Eyebrow> : null}
      <h1 className={cn("font-display text-2xl font-semibold uppercase leading-tight tracking-wide md:text-3xl", gelap ? "text-white" : "text-navy")}>
        {judul}
        {kataKunci ? <> <span className={gelap ? "text-gold" : "text-gold-text"}>{kataKunci}</span></> : null}
      </h1>
      {deskripsi ? <p className={cn("max-w-prose text-sm", gelap ? "text-mist" : "text-muted")}>{deskripsi}</p> : null}
    </header>
  );
}
