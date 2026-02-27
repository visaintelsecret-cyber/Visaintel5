const metrics = {
  requestsTotal: 0,
  requestsByStatus: {} as Record<number, number>,
  requestDurationMs: 0,
  errorsTotal: 0,
  startTime: Date.now(),
};

export function recordRequest(status: number, durationMs: number): void {
  metrics.requestsTotal++;
  metrics.requestsByStatus[status] = (metrics.requestsByStatus[status] ?? 0) + 1;
  metrics.requestDurationMs += durationMs;
}

export function recordError(): void {
  metrics.errorsTotal++;
}

export function getMetrics(): typeof metrics {
  return { ...metrics };
}

export function getUptimeSeconds(): number {
  return Math.floor((Date.now() - metrics.startTime) / 1000);
}
