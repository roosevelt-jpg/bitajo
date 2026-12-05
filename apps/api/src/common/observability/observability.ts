/**
 * Observability hooks — in-process stubs + optional OTLP/HTTP export via OTEL_*.
 */
import {
  bufferMetric,
  exportSpan,
  initOtelExporter,
  otelEnabled,
  shutdownOtelExporter,
} from "./otel-exporter";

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

export { initOtelExporter, shutdownOtelExporter, otelEnabled };

export function incr(metric: MetricName, labels: Record<string, string> = {}, by = 1) {
  const key = `${metric}|${stableLabels(labels)}`;
  counters.set(key, (counters.get(key) ?? 0) + by);
  bufferMetric(metric, by, "counter", labels);
}

export function observe(metric: MetricName, value: number, labels: Record<string, string> = {}) {
  const key = `${metric}|${stableLabels(labels)}`;
  const arr = histograms.get(key) ?? [];
  arr.push(value);
  if (arr.length > 500) arr.shift();
  histograms.set(key, arr);
  bufferMetric(metric, value, "histogram", labels);
}

export function startSpan(name: string): SpanHandle {
  const started = Date.now();
  return {
    name,
    end(attrs = {}) {
      const ended = Date.now();
      observe("http.request", ended - started, {
        span: name,
        ...Object.fromEntries(
          Object.entries(attrs).map(([k, v]) => [k, String(v)]),
        ),
      });
      void exportSpan({ name, startMs: started, endMs: ended, attrs });
    },
  };
}

export function snapshotMetrics(): {
  counters: Record<string, number>;
  histograms: Record<string, { count: number; p50?: number; p99?: number }>;
  otelExport: boolean;
  otelMode: "sdk" | "lightweight" | "off";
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
  let sdkOn = false;
  try {
    // Avoid hard cycle at module load — resolve lazily
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const inst = require("../../instrumentation") as {
      nodeSdkStarted?: () => boolean;
    };
    sdkOn = Boolean(inst.nodeSdkStarted?.());
  } catch {
    sdkOn = false;
  }
  const light = otelEnabled();
  return {
    counters: counterOut,
    histograms: histOut,
    otelExport: sdkOn || light,
    otelMode: sdkOn ? "sdk" : light ? "lightweight" : "off",
  };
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
