/** Status form login. Dipisah dari file "use server" karena file itu hanya boleh mengekspor fungsi async. */
export type StatusLogin = {
  /** Pesan umum (login salah, akun nonaktif, terlalu banyak percobaan). */
  pesan?: string;
  /** Pesan per kolom dari validasi. */
  galat?: { username?: string; password?: string };
  /** Username terakhir diketik, supaya tidak hilang saat form di-reset React. Password tidak pernah dikembalikan. */
  username?: string;
};

export const STATUS_LOGIN_AWAL: StatusLogin = {};
