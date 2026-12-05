/**
 * Observability hooks (Phase 4) — OpenTelemetry-ready stubs.
 * Swap implementations for real OTEL exporters via OTEL_* env in staging/prod.
 */

export type MetricName =
  | "http.request"
  | "ledger.post"
  | "webhook.age_ms"
  | "fraud.score"
  | "corridor.flag_check";

export interface SpanHandle {
  name: string;
  end(attrs?: Record<string, string | number | boolean>): void;
}

const counters = new Map<string, number>();
const histograms = new Map<string, number[]>();

export function incr(metric: MetricName, labels: Record<string, string> = {}, by = 1) {
  const key = `${metric}|${stableLabels(labels)}`;
  counters.set(key, (counters.get(key) ?? 0) + by);
}

export function observe(metric: MetricName, value: number, labels: Record<string, string> = {}) {
  const key = `${metric}|${stableLabels(labels)}`;
  const arr = histograms.get(key) ?? [];
  arr.push(value);
  if (arr.length > 500) arr.shift();
  histograms.set(key, arr);
}

export function startSpan(name: string): SpanHandle {
  const started = Date.now();
  return {
    name,
    end(attrs = {}) {
      observe("http.request", Date.now() - started, {
        span: name,
        ...Object.fromEntries(
          Object.entries(attrs).map(([k, v]) => [k, String(v)]),
        ),
      });
    },
  };
}

export function snapshotMetrics(): {
  counters: Record<string, number>;
  histograms: Record<string, { count: number; p50?: number; p99?: number }>;
} {
  const counterOut: Record<string, number> = {};
  for (const [k, v] of counters) counterOut[k] = v;

  const histOut: Record<string, { count: number; p50?: number; p99?: number }> = {};
  for (const [k, values] of histograms) {
    const sorted = [...values].sort((a, b) => a - b);
    histOut[k] = {
      count: sorted.length,
      p50: sorted[Math.floor(sorted.length * 0.5)],
      p99: sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * 0.99))],
    };
  }
  return { counters: counterOut, histograms: histOut };
}

export function resetMetricsForTests() {
  counters.clear();
  histograms.clear();
}

function stableLabels(labels: Record<string, string>): string {
  return Object.keys(labels)
    .sort()
    .map((k) => `${k}=${labels[k]}`)
    .join(",");
}

/** Trace context propagation stub (W3C traceparent) */
export function parseTraceparent(header?: string): { traceId: string; spanId: string } | null {
  if (!header) return null;
  const parts = header.split("-");
  if (parts.length < 3) return null;
  return { traceId: parts[1]!, spanId: parts[2]! };
}
