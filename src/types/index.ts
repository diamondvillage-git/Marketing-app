export type {
  Database,
  Json,
  Id,
  Role,
  PeriodeNomor,
  LampiranItem,
  ProfilRow,
  PerumahanRow,
  PengajuanDanaRow,
  EvaluasiDanaRow,
  LogPerubahanRow,
  VRekapRow,
} from "./database";

/** Kunci unik satu periode pengisian. */
export type TahunBulanPeriode = {
  tahun: number;
  bulan: number; // 1-12
  periode: 1 | 2;
};
