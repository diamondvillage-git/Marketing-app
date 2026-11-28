"use client";

import { forwardRef, useState, type InputHTMLAttributes } from "react";
import { Eye, EyeOff } from "lucide-react";
import { cn } from "@/lib/utils/cn";
import { Input } from "./input";

type Props = Omit<InputHTMLAttributes<HTMLInputElement>, "type"> & { error?: string };

/** Kolom password dengan tombol tampilkan/sembunyikan (target sentuh 44 px). */
export const PasswordInput = forwardRef<HTMLInputElement, Props>(function PasswordInput({ className, ...sisa }, ref) {
  const [tampil, setTampil] = useState(false);
  return (
    <div className="relative">
      <Input ref={ref} type={tampil ? "text" : "password"} className={cn("pr-12", className)} {...sisa} />
      <button
        type="button"
        onClick={() => setTampil((v) => !v)}
        aria-label={tampil ? "Sembunyikan password" : "Tampilkan password"}
        aria-pressed={tampil}
        className="absolute inset-y-0 right-0 flex w-11 items-center justify-center text-muted hover:text-navy"
      >
        {tampil ? <EyeOff className="h-5 w-5" aria-hidden /> : <Eye className="h-5 w-5" aria-hidden />}
      </button>
    </div>
  );
});
