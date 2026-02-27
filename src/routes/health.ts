import type { Request, Response } from "express";
import { query } from "../db/index.js";
import { logger } from "../lib/logger.js";

export async function healthCheck(_req: Request, res: Response): Promise<void> {
  try {
    await query("SELECT 1");
    res.json({
      status: "ok",
      timestamp: new Date().toISOString(),
      database: "connected",
    });
  } catch (err) {
    logger.error("Health check failed", { error: err instanceof Error ? err.message : err });
    res.status(503).json({
      status: "error",
      timestamp: new Date().toISOString(),
      database: "disconnected",
    });
  }
}
