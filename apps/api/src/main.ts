import { NestFactory } from "@nestjs/core";
import { ValidationPipe, Logger } from "@nestjs/common";
import { AppModule } from "./app.module";
import {
  initOtelExporter,
  otelEnabled,
  shutdownOtelExporter,
} from "./common/observability/observability";

async function bootstrap() {
  initOtelExporter();
  const app = await NestFactory.create(AppModule, {
    logger: ["error", "warn", "log", "debug"],
    rawBody: true,
  });

  app.setGlobalPrefix("v1");
  app.enableCors({
    origin: process.env.CORS_ORIGIN?.split(",") ?? ["http://localhost:3000"],
    credentials: true,
  });
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      transform: true,
      forbidNonWhitelisted: true,
    }),
  );

  const port = Number(process.env.API_PORT ?? 3001);
  const host = process.env.API_HOST ?? "0.0.0.0";
  await app.listen(port, host);
  Logger.log(
    `Bitajo API listening on http://${host}:${port}/v1` +
      (otelEnabled() ? " (OTLP export on)" : ""),
    "Bootstrap",
  );

  const shutdown = async () => {
    shutdownOtelExporter();
    await app.close();
  };
  process.once("SIGTERM", () => void shutdown());
  process.once("SIGINT", () => void shutdown());
}

bootstrap();
