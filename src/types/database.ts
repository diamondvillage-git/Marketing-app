/**
 * Tipe tabel Supabase, ditulis tangan mengikuti SQL di panduan (Langkah 5, Blok 1-3).
 * Skema TIDAK diubah di sini; file ini hanya mencerminkan skema yang sudah ada.
 * Nanti bisa diganti hasil `supabase gen types typescript` bila diinginkan.
 */

export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

/** Semua kolom id adalah uuid (string). */
export type Id = string;

export type Role = "admin" | "marketing";
export type PeriodeNomor = 1 | 2;

/** Isi kolom jsonb evaluasi_dana.lampiran */
export type LampiranItem = {
  nama: string;
  path: string;
  tipe: string;
  ukuran: number;
};

export type ProfilRow = {
  id: Id; // sama dengan auth.users.id
  username: string;
  nama_marketing: string;
  pic: string | null;
  foto_url: string | null;
  facebook: string | null;
  instagram: string | null;
  tiktok: string | null;
  role: Role;
  aktif: boolean;
  created_at: string;
};

export type PerumahanRow = {
  id: Id;
  nama: string;
  aktif: boolean;
};

export type PengajuanDanaRow = {
  id: Id;
  marketing_id: Id;
  tahun: number;
  bulan: number;
  periode: PeriodeNomor;
  dana_diajukan: number;
  perumahan: string[];
  media: string[];
  media_lainnya: string | null;
  created_at: string;
  updated_at: string;
};

export type EvaluasiDanaRow = {
  id: Id;
  marketing_id: Id;
  pengajuan_id: Id | null;
  tahun: number;
  bulan: number;
  periode: PeriodeNomor;
  dana_tersisa: number;
  perumahan: string[];
  media: string[];
  media_lainnya: string | null;
  lampiran: LampiranItem[];
  created_at: string;
  updated_at: string;
};

export type LogPerubahanRow = {
  id: Id;
  aktor_id: Id | null;
  aksi: string;
  target: string | null;
  detail: Json | null;
  created_at: string;
};

/** View v_rekap: pengajuan LEFT JOIN evaluasi (satu baris per pengajuan). Belum ada evaluasi -> kolom e.* null. */
export type VRekapRow = {
  pengajuan_id: Id;
  evaluasi_id: Id | null;
  marketing_id: Id;
  nama_marketing: string;
  tahun: number;
  bulan: number;
  periode: PeriodeNomor;
  dana_diajukan: number;
  dana_tersisa: number | null;
  dana_terpakai: number | null;
  perumahan: string[];
  media: string[];
  media_lainnya: string | null;
  lampiran: LampiranItem[] | null;
};

type DenganDefault<Row, Opsional extends keyof Row> = Omit<Row, Opsional> & Partial<Pick<Row, Opsional>>;

export type Database = {
  public: {
    Tables: {
      profiles: {
        Row: ProfilRow;
        Insert: DenganDefault<
          ProfilRow,
          "pic" | "foto_url" | "facebook" | "instagram" | "tiktok" | "role" | "aktif" | "created_at"
        >;
        Update: Partial<ProfilRow>;
        Relationships: [];
      };
      perumahan: {
        Row: PerumahanRow;
        Insert: DenganDefault<PerumahanRow, "id" | "aktif">;
        Update: Partial<PerumahanRow>;
        Relationships: [];
      };
      pengajuan_dana: {
        Row: PengajuanDanaRow;
        Insert: DenganDefault<PengajuanDanaRow, "id" | "media_lainnya" | "created_at" | "updated_at">;
        Update: Partial<PengajuanDanaRow>;
        Relationships: [];
      };
      evaluasi_dana: {
        Row: EvaluasiDanaRow;
        Insert: DenganDefault<
          EvaluasiDanaRow,
          "id" | "pengajuan_id" | "media_lainnya" | "lampiran" | "created_at" | "updated_at"
        >;
        Update: Partial<EvaluasiDanaRow>;
        Relationships: [];
      };
      log_perubahan: {
        Row: LogPerubahanRow;
        Insert: DenganDefault<LogPerubahanRow, "id" | "aktor_id" | "target" | "detail" | "created_at">;
        Update: Partial<LogPerubahanRow>;
        Relationships: [];
      };
    };
    Views: {
      v_rekap: {
        Row: VRekapRow;
        Relationships: [];
      };
    };
    Functions: { [_ in never]: never };
    Enums: { [_ in never]: never };
    CompositeTypes: { [_ in never]: never };
  };
};
