"use client";

import { useFormStatus } from "react-dom";
import { LogOut } from "lucide-react";
import { Button } from "@/components/ui/button";
import { keluar } from "@/lib/auth/actions";

function TombolKirim() {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" variant="outline" size="sm" loading={pending}>
      {pending ? null : <LogOut className="h-4 w-4" aria-hidden />}
      Keluar
    </Button>
  );
}

export function TombolKeluar() {
  return (
    <form action={keluar}>
      <TombolKirim />
    </form>
  );
}
