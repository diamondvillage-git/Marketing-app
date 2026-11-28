import { Loader2 } from "lucide-react";
import { cn } from "@/lib/utils/cn";

export function Spinner({ className, label = "Memuat" }: { className?: string; label?: string }) {
  return <Loader2 aria-label={label} role="status" className={cn("h-4 w-4 motion-safe:animate-spin", className)} />;
}
