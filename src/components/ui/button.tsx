import { forwardRef, type ButtonHTMLAttributes } from "react";
import { cn } from "@/lib/utils/cn";
import { Spinner } from "./spinner";

export type ButtonVariant = "primary" | "secondary" | "outline" | "ghost" | "danger";
export type ButtonSize = "md" | "sm" | "icon";

const varian: Record<ButtonVariant, string> = {
  // Tombol utama: pil emas dengan teks navy
  primary: "bg-gold-gradient text-navy shadow-card hover:brightness-105 active:brightness-95",
  secondary: "bg-navy text-white hover:bg-navy-700",
  outline: "border border-navy/25 bg-surface text-navy hover:bg-navy/5",
  ghost: "text-navy hover:bg-navy/5",
  danger: "bg-crimson text-white hover:brightness-110",
};

const ukuran: Record<ButtonSize, string> = {
  md: "min-h-11 px-6 text-sm",
  sm: "min-h-11 px-4 text-sm md:min-h-9 md:px-3.5",
  icon: "min-h-11 min-w-11 p-0 md:min-h-9 md:min-w-9",
};

export type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: ButtonVariant;
  size?: ButtonSize;
  /** Tombol dinonaktifkan dan menampilkan spinner (mencegah kirim ganda). */
  loading?: boolean;
};

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { variant = "primary", size = "md", loading = false, disabled, className, children, type = "button", ...sisa },
  ref,
) {
  return (
    <button
      ref={ref}
      type={type}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={cn(
        "inline-flex items-center justify-center gap-2 rounded-full font-semibold transition",
        "disabled:cursor-not-allowed disabled:opacity-60",
        varian[variant],
        ukuran[size],
        className,
      )}
      {...sisa}
    >
      {loading ? <Spinner /> : null}
      {children}
    </button>
  );
});
