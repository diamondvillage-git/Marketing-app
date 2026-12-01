import Image from "next/image";
import { cn } from "@/lib/utils/cn";

/**
 * Logo Diamond Group (public/logo.png, latar transparan) + tulisan merek.
 * Satu tempat untuk login dan header. `tumpuk` menaruh ikon di atas tulisan (halaman login).
 */
export function Logo({
  gelap = false,
  tumpuk = false,
  prioritas = false,
  className,
}: {
  /** true bila di atas latar navy. */
  gelap?: boolean;
  tumpuk?: boolean;
  /** true untuk logo yang langsung terlihat saat halaman dibuka (menghindari lazy load). */
  prioritas?: boolean;
  className?: string;
}) {
  return (
    <span className={cn("inline-flex items-center gap-3", tumpuk && "flex-col gap-4", className)}>
      {/* alt kosong: tulisan merek di sebelahnya sudah menyampaikan nama yang sama */}
      <Image
        src="/logo.png"
        alt=""
        width={640}
        height={510}
        priority={prioritas}
        className={tumpuk ? "h-16 w-auto" : "h-8 w-auto"}
      />
      <span className="font-display text-base font-semibold uppercase leading-none tracking-[0.2em]">
        <span className={gelap ? "text-gold" : "text-gold-text"}>Diamond</span>{" "}
        <span className={gelap ? "text-white" : "text-navy"}>Group</span>
      </span>
    </span>
  );
}
