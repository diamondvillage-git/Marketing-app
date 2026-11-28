import type { Role } from "@/types";

export const RUTE_LOGIN = "/login";
export const RUTE_ADMIN = "/admin";
export const RUTE_MARKETING = "/marketing";

/** Halaman beranda untuk tiap peran setelah login. */
export function rumahUntukRole(role: Role): string {
  return role === "admin" ? RUTE_ADMIN : RUTE_MARKETING;
}

/** Alasan yang ditampilkan di /login lewat ?alasan=... */
export type AlasanLogin = "nonaktif" | "gangguan";

export function urlLogin(alasan?: AlasanLogin): string {
  return alasan ? `${RUTE_LOGIN}?alasan=${alasan}` : RUTE_LOGIN;
}
