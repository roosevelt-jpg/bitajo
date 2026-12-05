import { Controller, Get } from "@nestjs/common";
import { SkipThrottle } from "@nestjs/throttler";
import { PrismaService } from "../prisma/prisma.service";
import { snapshotMetrics } from "../common/observability/observability";
import { Public } from "../auth/decorators/public.decorator";

@Public()
@Controller("health")
export class HealthController {
  constructor(private readonly prisma: PrismaService) {}

  @Get()
  @SkipThrottle()
  async check() {
    let db: "up" | "down" = "down";
    try {
      await this.prisma.$queryRaw`SELECT 1`;
      db = "up";
    } catch {
      db = "down";
    }
    return {
      status: db === "up" ? "ok" : "degraded",
      service: "bitajo-api",
      brand: "Bitajo",
      db,
      timestamp: new Date().toISOString(),
    };
  }

  /** In-process metrics snapshot (Phase 4 observability hook) */
  @Get("metrics")
  @SkipThrottle()
  metrics() {
    const snap = snapshotMetrics();
    return {
      service: "bitajo-api",
      ...snap,
      note:
        snap.otelMode === "sdk"
          ? "In-process snapshot + OTEL Node SDK (HTTP/Nest/Prisma)"
          : snap.otelMode === "lightweight"
            ? "In-process snapshot + lightweight OTLP/HTTP export"
            : "In-process snapshot — set OTEL_EXPORTER_OTLP_ENDPOINT to enable SDK",
    };
  }
}
