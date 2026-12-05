/**
 * Lightweight OTLP/HTTP JSON exporter — activates when OTEL_EXPORTER_OTLP_ENDPOINT is set.
 * Keeps in-process stubs as primary; mirrors spans/metrics to the collector.
 */

type AttrMap = Record<string, string | number | boolean>;

const serviceName = () =>
  process.env.OTEL_SERVICE_NAME?.trim() || "bitajo-api";

const endpoint = () => process.env.OTEL_EXPORTER_OTLP_ENDPOINT?.trim() || "";

export function otelEnabled(): boolean {
  return Boolean(endpoint());
}

function resourceAttrs() {
  return [
    { key: "service.name", value: { stringValue: serviceName() } },
    {
      key: "deployment.environment",
      value: { stringValue: process.env.NODE_ENV ?? "development" },
    },
  ];
}

function toAttrs(attrs: AttrMap) {
  return Object.entries(attrs).map(([key, value]) => {
    if (typeof value === "number") {
      return { key, value: { doubleValue: value } };
    }
    if (typeof value === "boolean") {
      return { key, value: { boolValue: value } };
    }
    return { key, value: { stringValue: String(value) } };
  });
}

function hexId(bytes: number): string {
  const arr = new Uint8Array(bytes);
  for (let i = 0; i < bytes; i++) arr[i] = Math.floor(Math.random() * 256);
  return Array.from(arr, (b) => b.toString(16).padStart(2, "0")).join("");
}

const metricBuffer: Array<{
  name: string;
  value: number;
  kind: "counter" | "histogram";
  labels: Record<string, string>;
  timeUnixNano: string;
}> = [];

let flushTimer: NodeJS.Timeout | null = null;

export function initOtelExporter() {
  if (!otelEnabled()) return;
  if (flushTimer) return;
  const ms = Number(process.env.OTEL_METRIC_EXPORT_INTERVAL_MS ?? 15_000);
  flushTimer = setInterval(() => {
    void flushMetrics();
  }, Number.isFinite(ms) && ms >= 5_000 ? ms : 15_000);
  flushTimer.unref?.();
}

export function shutdownOtelExporter() {
  if (flushTimer) clearInterval(flushTimer);
  flushTimer = null;
  void flushMetrics();
}

export async function exportSpan(input: {
  name: string;
  startMs: number;
  endMs: number;
  attrs?: AttrMap;
}) {
  if (!otelEnabled()) return;
  const base = endpoint().replace(/\/$/, "");
  const body = {
    resourceSpans: [
      {
        resource: { attributes: resourceAttrs() },
        scopeSpans: [
          {
            scope: { name: "bitajo-api", version: "0.1.0" },
            spans: [
              {
                traceId: hexId(16),
                spanId: hexId(8),
                name: input.name,
                kind: 1,
                startTimeUnixNano: String(BigInt(input.startMs) * 1_000_000n),
                endTimeUnixNano: String(BigInt(input.endMs) * 1_000_000n),
                attributes: toAttrs(input.attrs ?? {}),
                status: { code: 1 },
              },
            ],
          },
        ],
      },
    ],
  };
  await postJson(`${base}/v1/traces`, body);
}

export function bufferMetric(
  name: string,
  value: number,
  kind: "counter" | "histogram",
  labels: Record<string, string>,
) {
  if (!otelEnabled()) return;
  metricBuffer.push({
    name,
    value,
    kind,
    labels,
    timeUnixNano: String(BigInt(Date.now()) * 1_000_000n),
  });
  if (metricBuffer.length >= 100) void flushMetrics();
}

async function flushMetrics() {
  if (!otelEnabled() || metricBuffer.length === 0) return;
  const batch = metricBuffer.splice(0, metricBuffer.length);
  const base = endpoint().replace(/\/$/, "");
  const body = {
    resourceMetrics: [
      {
        resource: { attributes: resourceAttrs() },
        scopeMetrics: [
          {
            scope: { name: "bitajo-api", version: "0.1.0" },
            metrics: batch.map((m) =>
              m.kind === "counter"
                ? {
                    name: m.name,
                    sum: {
                      dataPoints: [
                        {
                          asDouble: m.value,
                          timeUnixNano: m.timeUnixNano,
                          attributes: toAttrs(m.labels),
                        },
                      ],
                      aggregationTemporality: 2,
                      isMonotonic: true,
                    },
                  }
                : {
                    name: m.name,
                    histogram: {
                      dataPoints: [
                        {
                          count: 1,
                          sum: m.value,
                          timeUnixNano: m.timeUnixNano,
                          attributes: toAttrs(m.labels),
                          bucketCounts: ["0", "1"],
                          explicitBounds: [m.value],
                        },
                      ],
                      aggregationTemporality: 2,
                    },
                  },
            ),
          },
        ],
      },
    ],
  };
  await postJson(`${base}/v1/metrics`, body);
}

async function postJson(url: string, body: unknown) {
  try {
    const headers: Record<string, string> = {
      "Content-Type": "application/json",
    };
    const auth = process.env.OTEL_EXPORTER_OTLP_HEADERS?.trim();
    if (auth) {
      for (const part of auth.split(",")) {
        const [k, ...rest] = part.split("=");
        if (k && rest.length) headers[k.trim()] = rest.join("=").trim();
      }
    }
    await fetch(url, {
      method: "POST",
      headers,
      body: JSON.stringify(body),
    });
  } catch {
    // Fail-open: never break money paths on telemetry
  }
}
