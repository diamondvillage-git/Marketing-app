"use client";

import { useEffect, useState } from "react";

/** Menunda nilai (mis. kata pencarian) agar tidak memicu query di setiap ketukan. */
export function useDebounce<T>(nilai: T, jeda = 300): T {
  const [tertunda, setTertunda] = useState(nilai);
  useEffect(() => {
    const t = setTimeout(() => setTertunda(nilai), jeda);
    return () => clearTimeout(t);
  }, [nilai, jeda]);
  return tertunda;
}
