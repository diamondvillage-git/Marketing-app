"use client";

import { forwardRef, useId, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes, type TextareaHTMLAttributes } from "react";
import { cn } from "@/lib/utils/cn";
import { formatAngkaInput, parseRupiah } from "@/lib/utils/format";

const dasar =
  "w-full min-h-11 rounded-xl border bg-surface px-4 text-sm text-navy placeholder:text-muted/70 " +
  "transition focus:border-gold-dark focus:outline-none focus:ring-2 focus:ring-gold/40 " +
  "disabled:cursor-not-allowed disabled:bg-navy/5 disabled:text-muted read-only:bg-navy/5";

function kelasGaris(error?: string) {
  return error ? "border-crimson" : "border-navy/20";
}

export const Input = forwardRef<HTMLInputElement, InputHTMLAttributes<HTMLInputElement> & { error?: string }>(
  function Input({ className, error, ...sisa }, ref) {
    return (
      <input ref={ref} aria-invalid={error ? true : undefined} className={cn(dasar, kelasGaris(error), className)} {...sisa} />
    );
  },
);

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaHTMLAttributes<HTMLTextAreaElement> & { error?: string }>(
  function Textarea({ className, error, ...sisa }, ref) {
    return (
      <textarea
        ref={ref}
        aria-invalid={error ? true : undefined}
        className={cn(dasar, "min-h-24 py-3", kelasGaris(error), className)}
        {...sisa}
      />
    );
  },
);

export const Select = forwardRef<HTMLSelectElement, SelectHTMLAttributes<HTMLSelectElement> & { error?: string }>(
  function Select({ className, error, children, ...sisa }, ref) {
    return (
      <select ref={ref} aria-invalid={error ? true : undefined} className={cn(dasar, "pr-8", kelasGaris(error), className)} {...sisa}>
        {children}
      </select>
    );
  },
);

type RupiahInputProps = Omit<InputHTMLAttributes<HTMLInputElement>, "value" | "onChange" | "type"> & {
  /** Nilai angka (bukan teks). null = kosong. */
  value: number | null;
  onChange: (nilai: number | null) => void;
  error?: string;
};

/** Input uang dengan awalan "Rp" dan pemisah ribuan otomatis saat mengetik. */
export const RupiahInput = forwardRef<HTMLInputElement, RupiahInputProps>(function RupiahInput(
  { value, onChange, error, className, ...sisa },
  ref,
) {
  return (
    <div className="relative">
      <span className="pointer-events-none absolute inset-y-0 left-4 flex items-center text-sm font-semibold text-muted">Rp</span>
      <input
        ref={ref}
        inputMode="numeric"
        autoComplete="off"
        aria-invalid={error ? true : undefined}
        className={cn(dasar, "tabular pl-11", kelasGaris(error), className)}
        value={formatAngkaInput(value)}
        onChange={(e) => onChange(parseRupiah(e.target.value))}
        {...sisa}
      />
    </div>
  );
});

export const Checkbox = forwardRef<HTMLInputElement, Omit<InputHTMLAttributes<HTMLInputElement>, "type"> & { label: ReactNode }>(
  function Checkbox({ label, className, ...sisa }, ref) {
    return (
      <label className={cn("flex min-h-11 cursor-pointer items-center gap-3 text-sm", className)}>
        <input ref={ref} type="checkbox" className="h-5 w-5 rounded border-navy/30 accent-navy" {...sisa} />
        <span>{label}</span>
      </label>
    );
  },
);

type FieldProps = {
  label: string;
  error?: string;
  hint?: string;
  wajib?: boolean;
  className?: string;
  /** Menerima id yang sudah dihubungkan ke label dan pesan error. */
  children: (props: { id: string; "aria-describedby"?: string }) => ReactNode;
};

/** Pembungkus label + kolom + petunjuk + pesan error. */
export function Field({ label, error, hint, wajib, className, children }: FieldProps) {
  const id = useId();
  const idPesan = `${id}-pesan`;
  const adaPesan = Boolean(error || hint);

  return (
    <div className={cn("space-y-1.5", className)}>
      <label htmlFor={id} className="block text-sm font-semibold text-navy">
        {label}
        {wajib ? <span className="ml-0.5 text-crimson" aria-hidden>*</span> : null}
      </label>
      {children({ id, "aria-describedby": adaPesan ? idPesan : undefined })}
      {adaPesan ? (
        <p id={idPesan} role={error ? "alert" : undefined} className={cn("text-xs", error ? "text-crimson" : "text-muted")}>
          {error ?? hint}
        </p>
      ) : null}
    </div>
  );
}
