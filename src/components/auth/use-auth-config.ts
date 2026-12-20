"use client";
import { useEffect, useState } from "react";

export type AuthConfig = { demoLogin: boolean };

export function useAuthConfig() {
  const [cfg, setCfg] = useState<AuthConfig | null>(null);
  const [error, setError] = useState(false);
  useEffect(() => {
    fetch("/api/auth/config")
      .then((r) => r.json() as Promise<AuthConfig>)
      .then(setCfg)
      .catch(() => setError(true));
  }, []);
  return { cfg, error };
}
