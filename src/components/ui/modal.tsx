"use client";

import { useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";
import { cn } from "@/lib/utils/cn";
import { Button } from "./button";

type ModalProps = {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  children?: ReactNode;
  footer?: ReactNode;
  size?: "sm" | "md" | "lg";
  /** Nonaktifkan penutupan lewat klik latar/Esc saat proses berjalan. */
  tutupDisabled?: boolean;
};

const lebar = { sm: "sm:max-w-sm", md: "sm:max-w-lg", lg: "sm:max-w-2xl" };
const FOKUS = 'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

/** Dialog: tampil sebagai lembar dari bawah di HP, kotak di tengah di layar lebar. */
export function Modal({ open, onClose, title, description, children, footer, size = "md", tutupDisabled }: ModalProps) {
  // true hanya di browser (portal butuh document); false saat render di server
  const siap = useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  );
  const panel = useRef<HTMLDivElement>(null);
  const onCloseRef = useRef(onClose);

  // Simpan onClose terbaru tanpa membuat efek di bawah berjalan ulang di setiap render
  useEffect(() => {
    onCloseRef.current = onClose;
  });

  useEffect(() => {
    if (!open) return;
    const sebelumnya = document.activeElement as HTMLElement | null;
    const overflowAwal = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    panel.current?.focus();

    function tekan(e: KeyboardEvent) {
      if (e.key === "Escape" && !tutupDisabled) {
        onCloseRef.current();
        return;
      }
      if (e.key !== "Tab" || !panel.current) return;
      const bisaFokus = Array.from(panel.current.querySelectorAll<HTMLElement>(FOKUS));
      const pertama = bisaFokus[0];
      const terakhir = bisaFokus[bisaFokus.length - 1];
      if (!pertama || !terakhir) return;
      if (e.shiftKey && document.activeElement === pertama) {
        e.preventDefault();
        terakhir.focus();
      } else if (!e.shiftKey && document.activeElement === terakhir) {
        e.preventDefault();
        pertama.focus();
      }
    }
    document.addEventListener("keydown", tekan);
    return () => {
      document.removeEventListener("keydown", tekan);
      document.body.style.overflow = overflowAwal;
      sebelumnya?.focus();
    };
  }, [open, tutupDisabled]);

  if (!siap || !open) return null;

  return createPortal(
    <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-4">
      <div className="absolute inset-0 bg-navy/60" onClick={() => !tutupDisabled && onClose()} aria-hidden />
      <div
        ref={panel}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        tabIndex={-1}
        className={cn(
          "relative flex max-h-[92vh] w-full flex-col rounded-t-3xl bg-surface shadow-pop outline-none sm:rounded-2xl",
          lebar[size],
        )}
      >
        <div className="flex items-start justify-between gap-4 p-5 pb-3">
          <div>
            <h2 className="font-display text-lg font-semibold uppercase tracking-wide text-navy">{title}</h2>
            {description ? <p className="mt-1 text-sm text-muted">{description}</p> : null}
          </div>
          <Button variant="ghost" size="icon" onClick={onClose} disabled={tutupDisabled} aria-label="Tutup">
            <X className="h-5 w-5" />
          </Button>
        </div>
        {children ? <div className="overflow-y-auto px-5 pb-5">{children}</div> : null}
        {footer ? <div className="flex flex-col-reverse gap-2 border-t border-navy/10 p-4 sm:flex-row sm:justify-end">{footer}</div> : null}
      </div>
    </div>,
    document.body,
  );
}

type ConfirmDialogProps = {
  open: boolean;
  onClose: () => void;
  /** Boleh async; dialog menampilkan loading sampai selesai, lalu tertutup. */
  onConfirm: () => void | Promise<void>;
  judul: string;
  pesan: string;
  labelKonfirmasi?: string;
  /** true untuk aksi berisiko (hapus, nonaktifkan): tombol merah. */
  berisiko?: boolean;
};

/** Konfirmasi sebelum menghapus atau mengubah data penting. */
export function ConfirmDialog({ open, onClose, onConfirm, judul, pesan, labelKonfirmasi = "Ya, lanjutkan", berisiko }: ConfirmDialogProps) {
  const [memproses, setMemproses] = useState(false);

  async function jalankan() {
    setMemproses(true);
    try {
      await onConfirm();
      onClose();
    } finally {
      setMemproses(false);
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={judul}
      description={pesan}
      size="sm"
      tutupDisabled={memproses}
      footer={
        <>
          <Button variant="outline" onClick={onClose} disabled={memproses}>
            Batal
          </Button>
          <Button variant={berisiko ? "danger" : "primary"} onClick={jalankan} loading={memproses}>
            {labelKonfirmasi}
          </Button>
        </>
      }
    />
  );
}
