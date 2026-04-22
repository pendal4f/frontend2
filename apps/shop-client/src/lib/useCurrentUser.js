import { useCallback, useEffect, useState } from "react";
import { shopApi } from "../api/shopApi";
import { clearTokens, getAccessToken, getRefreshToken } from "./tokens";

export function useCurrentUser() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  const refreshMe = useCallback(async () => {
    const hasTokens = Boolean(getAccessToken() && getRefreshToken());
    if (!hasTokens) {
      setUser(null);
      setLoading(false);
      return;
    }

    setLoading(true);
    try {
      const data = await shopApi.me();
      setUser(data?.user ?? null);
    } catch {
      clearTokens();
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshMe();
  }, [refreshMe]);

  return { user, setUser, loading, refreshMe };
}

