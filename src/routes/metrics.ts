import type { Request, Response } from "express";
import { getMetrics, getUptimeSeconds } from "../lib/metrics.js";

export function metricsHandler(_req: Request, res: Response): void {
  const m = getMetrics();
  const uptime = getUptimeSeconds();
  res.set("Content-Type", "text/plain; charset=utf-8");
  res.send(
    [
      `# HELP visaintel_requests_total Total HTTP requests`,
      `# TYPE visaintel_requests_total counter`,
      `visaintel_requests_total ${m.requestsTotal}`,
      `# HELP visaintel_errors_total Total errors`,
      `# TYPE visaintel_errors_total counter`,
      `visaintel_errors_total ${m.errorsTotal}`,
      `# HELP visaintel_uptime_seconds Process uptime in seconds`,
      `# TYPE visaintel_uptime_seconds gauge`,
      `visaintel_uptime_seconds ${uptime}`,
    ].join("\n")
  );
}
