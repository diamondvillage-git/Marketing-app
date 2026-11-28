import { cn } from "@/lib/utils/cn";

/** Foto profil bulat; bila belum ada foto tampil inisial nama. */
export function Avatar({ nama, url, className }: { nama: string; url?: string | null; className?: string }) {
  const inisial = nama
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((kata) => kata[0]?.toUpperCase() ?? "")
    .join("");

  if (url) {
    // eslint-disable-next-line @next/next/no-img-element -- URL publik Supabase Storage, tidak perlu optimasi next/image
    return <img src={url} alt="" className={cn("h-10 w-10 shrink-0 rounded-full object-cover", className)} />;
  }
  return (
    <span
      aria-hidden
      className={cn(
        "flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-navy-100 text-xs font-bold text-navy-700",
        className,
      )}
    >
      {inisial || "?"}
    </span>
  );
}
