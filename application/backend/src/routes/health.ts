import { Router, type Request, type Response } from "express";
import prisma from "../db/prisma.js"; // adjust path as needed

const router = Router();

router.get("/health", async (_req: Request, res: Response) => {
  try {
    // $queryRaw runs a raw SQL query — good for a smoke test
    // since it doesn't depend on any specific table existing
    await prisma.$queryRaw`SELECT 1`;

    res.json({
      status: "ok",
      db: "connected",
    });
  } catch (error) {
    res.status(500).json({
      status: "error",
      db: "unreachable",
      detail: error instanceof Error ? error.message : String(error),
    });
  }
});

export default router;