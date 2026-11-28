import type { HTMLAttributes, ReactNode, TdHTMLAttributes, ThHTMLAttributes } from "react";
import { ChevronDown, ChevronsUpDown, ChevronUp } from "lucide-react";
import { cn } from "@/lib/utils/cn";

/** Pembungkus tabel: bisa digeser ke samping di HP, sudut membulat. */
export function Table({ className, children }: { className?: string; children: ReactNode }) {
  return (
    <div className={cn("overflow-x-auto rounded-2xl border border-navy/10 bg-surface shadow-card", className)}>
      <table className="w-full min-w-max border-collapse text-sm">{children}</table>
    </div>
  );
}

export function THead({ className, ...sisa }: HTMLAttributes<HTMLTableSectionElement>) {
  return <thead className={cn("bg-navy text-left text-white", className)} {...sisa} />;
}

export function TBody({ className, ...sisa }: HTMLAttributes<HTMLTableSectionElement>) {
  return <tbody className={cn("divide-y divide-navy/10", className)} {...sisa} />;
}

export function Tr({ className, ...sisa }: HTMLAttributes<HTMLTableRowElement>) {
  return <tr className={cn("hover:bg-cream/60", className)} {...sisa} />;
}

type ThProps = ThHTMLAttributes<HTMLTableCellElement> & {
  /** Arah urutan kolom ini saat ini; undefined = kolom tidak sedang diurutkan. */
  arah?: "asc" | "desc";
  /** Jika diisi, header bisa diklik untuk mengurutkan. */
  onUrut?: () => void;
};

export function Th({ className, arah, onUrut, children, ...sisa }: ThProps) {
  const ikon = arah === "asc" ? <ChevronUp className="h-4 w-4" /> : arah === "desc" ? <ChevronDown className="h-4 w-4" /> : <ChevronsUpDown className="h-4 w-4 opacity-50" />;
  return (
    <th
      scope="col"
      aria-sort={arah === "asc" ? "ascending" : arah === "desc" ? "descending" : undefined}
      className={cn("whitespace-nowrap px-4 py-3 text-xs font-semibold tracking-wide", className)}
      {...sisa}
    >
      {onUrut ? (
        <button type="button" onClick={onUrut} className="inline-flex min-h-11 items-center gap-1 md:min-h-0">
          {children}
          {ikon}
        </button>
      ) : (
        children
      )}
    </th>
  );
}

export function Td({ className, ...sisa }: TdHTMLAttributes<HTMLTableCellElement>) {
  return <td className={cn("px-4 py-3 align-middle text-navy", className)} {...sisa} />;
}

/** Baris kosong yang informatif; letakkan di dalam <TBody>. */
export function TableEmpty({ colSpan, judul, pesan, aksi }: { colSpan: number; judul: string; pesan?: string; aksi?: ReactNode }) {
  return (
    <tr>
      <td colSpan={colSpan} className="px-4 py-12 text-center">
        <p className="font-semibold text-navy">{judul}</p>
        {pesan ? <p className="mx-auto mt-1 max-w-sm text-sm text-muted">{pesan}</p> : null}
        {aksi ? <div className="mt-4 flex justify-center">{aksi}</div> : null}
      </td>
    </tr>
  );
}
