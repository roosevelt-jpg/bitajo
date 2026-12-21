import { NestFactory } from "@nestjs/core";
import type { NestExpressApplication } from "@nestjs/platform-express";
import { ValidationPipe, Logger } from "@nestjs/common";
import { AppModule } from "./app.module";
import { PartnerUnavailableFilter } from "./common/partner-unavailable.filter";
import {
  initOtelExporter,
  otelEnabled,
  shutdownOtelExporter,
} from "./common/observability/observability";
import { nodeSdkStarted } from "./instrumentation";

async function bootstrap() {
  // Prefer Node SDK auto-instrumentation when endpoint set; keep lightweight exporter as fallback.
  if (!nodeSdkStarted()) {
    initOtelExporter();
  }
  const app = await NestFactory.create<NestExpressApplication>(AppModule, {
    logger: ["error", "warn", "log", "debug"],
    rawBody: true,
    bodyParser: false,
  });
  app.useBodyParser("json", { limit: "8mb" });
  app.useBodyParser("urlencoded", { limit: "8mb", extended: true });

  app.setGlobalPrefix("v1");
  app.enableCors({
    origin: process.env.CORS_ORIGIN?.split(",").map((v) => v.trim()).filter(Boolean) ?? [
      "http://localhost:3000",
      "http://127.0.0.1:3000",
    ],
    credentials: true,
  });
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      transform: true,
      forbidNonWhitelisted: true,
    }),
  );
  app.useGlobalFilters(new PartnerUnavailableFilter());

  const port = Number(process.env.API_PORT ?? 3001);
  const host = process.env.API_HOST ?? "0.0.0.0";
  await app.listen(port, host);
  Logger.log(
    `Sawa API listening on http://${host}:${port}/v1` +
      (nodeSdkStarted()
        ? " (OTEL Node SDK on)"
        : otelEnabled()
          ? " (OTLP lightweight export on)"
          : ""),
    "Bootstrap",
  );

  const shutdown = async () => {
    if (!nodeSdkStarted()) shutdownOtelExporter();
    await app.close();
  };
  process.once("SIGTERM", () => void shutdown());
  process.once("SIGINT", () => void shutdown());
}

bootstrap();
