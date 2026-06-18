"use client";

import { useEffect, useState } from "react";
import { useAuth, useUser } from "@clerk/nextjs";
import { getMe, type User } from "@/lib/api";

export function useAppUser() {
  const { isLoaded, isSignedIn } = useUser();
  const { getToken } = useAuth();
  const [appUser, setAppUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [needsOnboarding, setNeedsOnboarding] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isLoaded) return;

    if (!isSignedIn) {
      setAppUser(null);
      setNeedsOnboarding(false);
      setError(null);
      setLoading(false);
      return;
    }

    let cancelled = false;

    async function loadAppUser() {
      try {
        const token = await getToken();
        if (!token) throw new Error("No session token");

        const user = await getMe(token);
        if (!cancelled) {
          setAppUser(user);
          setNeedsOnboarding(false);
          setError(null);
        }
      } catch (err) {
        if (!cancelled) {
          const message = err instanceof Error ? err.message : "Failed to load user";
          setAppUser(null);
          setNeedsOnboarding(message === "User not found");
          setError(message === "User not found" ? null : message);
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    loadAppUser();
    return () => {
      cancelled = true;
    };
  }, [getToken, isLoaded, isSignedIn]);

  return { appUser, loading, needsOnboarding, error, isSignedIn: isSignedIn ?? false, getToken };
}
