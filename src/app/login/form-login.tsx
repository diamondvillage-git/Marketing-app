"use client";

import { useActionState, useState } from "react";
import { useSearchParams } from "next/navigation";
import { AlertCircle, Eye, EyeOff } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/input";
import { masuk } from "@/lib/auth/actions";
import { STATUS_LOGIN_AWAL } from "@/lib/auth/tipe";

const PESAN_ALASAN: Record<string, string> = {
  nonaktif: "Akun Anda tidak aktif atau belum siap dipakai. Hubungi admin.",
  gangguan: "Tidak dapat memverifikasi akun saat ini. Coba lagi sebentar lagi.",
};

export function FormLogin() {
  const [status, aksi, sedangProses] = useActionState(masuk, STATUS_LOGIN_AWAL);
  const [tampilPassword, setTampilPassword] = useState(false);
  const alasan = useSearchParams().get("alasan");

  const pesan = status.pesan ?? (alasan ? PESAN_ALASAN[alasan] : undefined);

  return (
    <form action={aksi} className="space-y-5" noValidate>
      {pesan ? (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-xl border border-crimson/30 bg-crimson/5 p-3 text-sm text-navy"
        >
          <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-crimson" aria-hidden />
          <p>{pesan}</p>
        </div>
      ) : null}

      <Field label="Username" wajib error={status.galat?.username}>
        {(props) => (
          <Input
            {...props}
            name="username"
            defaultValue={status.username}
            autoComplete="username"
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            required
            error={status.galat?.username}
          />
        )}
      </Field>

      <Field label="Password" wajib error={status.galat?.password}>
        {(props) => (
          <div className="relative">
            <Input
              {...props}
              name="password"
              type={tampilPassword ? "text" : "password"}
              autoComplete="current-password"
              className="pr-12"
              required
              error={status.galat?.password}
            />
            <button
              type="button"
              onClick={() => setTampilPassword((v) => !v)}
              aria-label={tampilPassword ? "Sembunyikan password" : "Tampilkan password"}
              aria-pressed={tampilPassword}
              className="absolute inset-y-0 right-0 flex w-11 items-center justify-center text-muted hover:text-navy"
            >
              {tampilPassword ? <EyeOff className="h-5 w-5" aria-hidden /> : <Eye className="h-5 w-5" aria-hidden />}
            </button>
          </div>
        )}
      </Field>

      <Button type="submit" loading={sedangProses} className="w-full">
        Masuk
      </Button>
    </form>
  );
}
