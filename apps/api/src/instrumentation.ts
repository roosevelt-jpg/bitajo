/**
 * OpenTelemetry Node SDK — load before Nest:
 *   node -r ./dist/instrumentation.js dist/main.js
 *
 * Activates when OTEL_EXPORTER_OTLP_ENDPOINT (or OTEL_TRACES_EXPORTER) is set.
 * Instruments HTTP/Express (auto), NestJS core, and Prisma.
 */
import { diag, DiagConsoleLogger, DiagLogLevel } from "@opentelemetry/api";

let started = false;

export function startNodeSdkInstrumentation(): boolean {
  if (started) return true;
  if (!shouldEnableOtel()) return false;

  if (process.env.OTEL_LOG_LEVEL === "debug") {
    diag.setLogger(new DiagConsoleLogger(), DiagLogLevel.DEBUG);
  }

  // Ensure service name for env-driven exporters
  if (!process.env.OTEL_SERVICE_NAME?.trim()) {
    process.env.OTEL_SERVICE_NAME = "bitajo-api";
  }

  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const { NodeSDK } = require("@opentelemetry/sdk-node") as typeof import("@opentelemetry/sdk-node");
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const { getNodeAutoInstrumentations } =
      require("@opentelemetry/auto-instrumentations-node") as typeof import("@opentelemetry/auto-instrumentations-node");
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const { NestInstrumentation } =
      require("@opentelemetry/instrumentation-nestjs-core") as {
        NestInstrumentation: new () => unknown;
      };
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const { PrismaInstrumentation } = require("@prisma/instrumentation") as {
      PrismaInstrumentation: new () => unknown;
    };

    const sdk = new NodeSDK({
      instrumentations: [
        getNodeAutoInstrumentations({
          "@opentelemetry/instrumentation-fs": { enabled: false },
        }),
        new NestInstrumentation() as never,
        new PrismaInstrumentation() as never,
      ],
    });

    sdk.start();
    started = true;

    const shutdown = () => {
      void sdk.shutdown().catch(() => undefined);
    };
    process.once("SIGTERM", shutdown);
    process.once("SIGINT", shutdown);
    return true;
  } catch (err) {
    console.warn(
      "[otel] Node SDK failed to start:",
      err instanceof Error ? err.message : err,
    );
    return false;
  }
}

function shouldEnableOtel(): boolean {
  if (process.env.OTEL_SDK_DISABLED === "true") return false;
  if (process.env.OTEL_EXPORTER_OTLP_ENDPOINT?.trim()) return true;
  const traces = process.env.OTEL_TRACES_EXPORTER?.trim();
  return Boolean(traces && traces !== "none");
}

export function nodeSdkStarted(): boolean {
  return started;
}

startNodeSdkInstrumentation();
