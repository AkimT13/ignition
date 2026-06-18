import { getAuth, requireAuth } from "@clerk/express";
import type { Request, RequestHandler } from "express";

import { getUserByClerkId } from "../db/dbInteractors/index.js";

export type AppUser = NonNullable<Awaited<ReturnType<typeof getUserByClerkId>>>;
export type AppUserRequest = Request & { appUser: AppUser };

export function requireAppUser(): RequestHandler[] {
  return [
    requireAuth(),
    async (req, res, next) => {
      try {
        const { userId: clerkId } = getAuth(req);
        if (!clerkId) {
          res.status(401).json({ error: "Unauthorized" });
          return;
        }

        const appUser = await getUserByClerkId(clerkId);
        if (!appUser) {
          res.status(404).json({ error: "User not found" });
          return;
        }

        (req as AppUserRequest).appUser = appUser;
        next();
      } catch {
        res.status(500).json({ error: "Failed to fetch user" });
      }
    },
  ];
}
