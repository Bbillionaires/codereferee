"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

/** Polls the server so the client portal reflects new activity without a manual reload. */
export function AutoRefresh({ intervalMs = 15000 }: { intervalMs?: number }) {
  const router = useRouter();

  useEffect(() => {
    const id = setInterval(() => router.refresh(), intervalMs);
    return () => clearInterval(id);
  }, [router, intervalMs]);

  return null;
}
