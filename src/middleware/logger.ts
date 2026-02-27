import type { Request, Response, NextFunction } from "express";
import { logger } from "../lib/logger.js";
import { recordRequest } from "../lib/metrics.js";

export function requestLogger(req: Request, res: Response, next: NextFunction): void {
  const start = Date.now();
  const method = req.method;
  const url = req.originalUrl ?? req.url;
  const ip = req.ip ?? req.socket.remoteAddress;

  res.on("finish", () => {
    const duration = Date.now() - start;
    const status = res.statusCode;
    recordRequest(status, duration);
    logger.info("request", {
      method,
      url,
      status,
      durationMs: duration,
      ip,
    });
  });

  next();
}
