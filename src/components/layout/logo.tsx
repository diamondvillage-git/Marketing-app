import { cn } from "@/lib/utils/cn";

/**
 * Wordmark sementara. Setelah file public/logo.png tersedia, ganti isi komponen ini dengan
 * <Image src="/logo.png" ... /> (satu tempat, dipakai di login dan header).
 */
export function Logo({ gelap = false, className }: { gelap?: boolean; className?: string }) {
  return (
    <span className={cn("font-display text-base font-semibold uppercase leading-none tracking-[0.2em]", className)}>
      <span className={gelap ? "text-gold" : "text-gold-dark"}>Diamond</span>{" "}
      <span className={gelap ? "text-white" : "text-navy"}>Group</span>
    </span>
  );
}
