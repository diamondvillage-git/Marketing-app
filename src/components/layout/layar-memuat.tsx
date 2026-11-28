import { Spinner } from "@/components/ui/spinner";

/** Tampilan sementara selagi sesi diperiksa di server. */
export function LayarMemuat() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-cream" aria-busy="true">
      <div className="flex items-center gap-3 text-sm text-muted">
        <Spinner className="h-5 w-5 text-navy" />
        <span>Memeriksa sesi…</span>
      </div>
    </div>
  );
}
