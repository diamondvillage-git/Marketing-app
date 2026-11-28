import { redirect } from "next/navigation";
import { urlLogin } from "@/lib/auth/rute";

/** Pengguna yang sudah login dialihkan sesuai peran oleh src/proxy.ts; yang lain ke /login. */
export default function Beranda() {
  redirect(urlLogin());
}
