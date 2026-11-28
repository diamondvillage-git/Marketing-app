import type { HTMLAttributes } from "react";
import { cn } from "@/lib/utils/cn";

export type BadgeVariant = "sukses" | "netral" | "peringatan" | "bahaya" | "info";

const varian: Record<BadgeVariant, string> = {
  sukses: "bg-success/10 text-success",
  netral: "bg-navy/5 text-muted",
  peringatan: "bg-gold/20 text-navy",
  bahaya: "bg-crimson/10 text-crimson",
  info: "bg-navy-100 text-navy-700",
};

/** Lencana status, mis. "Sudah" / "Belum" / "Diedit". */
export function Badge({
  variant = "netral",
  className,
  ...sisa
}: HTMLAttributes<HTMLSpanElement> & { variant?: BadgeVariant }) {
  return (
    <span
      className={cn("inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold", varian[variant], className)}
      {...sisa}
    />
  );
}
