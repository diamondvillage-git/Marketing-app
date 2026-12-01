import "server-only";
import { NextResponse } from "next/server";
import { z } from "zod";

/** Isi JSON permintaan, atau undefined bila rusak. */
export async function bacaJson(request: Request): Promise<unknown> {
  try {
    return await request.json();
  } catch {
    return undefined;
  }
}

export function galatValidasi(error: z.ZodError): NextResponse {
  return NextResponse.json({ pesan: "Data belum benar.", galat: z.flattenError(error).fieldErrors }, { status: 422 });
}

export function galatKolomServer(kolom: string, pesan: string, status = 422): NextResponse {
  return NextResponse.json({ pesan, galat: { [kolom]: [pesan] } }, { status });
}

export function galatServer(pesan = "Terjadi gangguan. Coba lagi."): NextResponse {
  return NextResponse.json({ pesan }, { status: 500 });
}

export function permintaanRusak(): NextResponse {
  return NextResponse.json({ pesan: "Permintaan tidak valid." }, { status: 400 });
}
