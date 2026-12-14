import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
} from "@nestjs/common";
import type { Response } from "express";

/** Hide database internals from account screens. */
export function publicErrorMessage(message: string): string {
  if (
    /prisma\.|Invalid `prisma|does not exist in the current database|P20\d\d/i.test(
      message,
    )
  ) {
    return "This page could not load your account data. Try again shortly.";
  }
  return message;
}
import {
  isPartnerUnavailableError,
  partnerUnavailableMessage,
} from "@bitajo/partners";

/**
 * Map live-adapter failures to HTTP 503 so clients can show an unavailable
 * state. Never invent partner results when a key or provider is missing.
 */
@Catch()
export class PartnerUnavailableFilter implements ExceptionFilter {
  catch(exception: unknown, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();

    if (exception instanceof HttpException) {
      const status = exception.getStatus();
      const body = exception.getResponse();
      response.status(status).json(
        typeof body === "string"
          ? { statusCode: status, message: body }
          : body,
      );
      return;
    }

    if (isPartnerUnavailableError(exception)) {
      const message = partnerUnavailableMessage(exception);
      response.status(HttpStatus.SERVICE_UNAVAILABLE).json({
        statusCode: HttpStatus.SERVICE_UNAVAILABLE,
        error: "Service Unavailable",
        code: "PARTNER_UNAVAILABLE",
        message,
      });
      return;
    }

    const raw =
      exception instanceof Error ? exception.message : "Internal server error";
    const message = publicErrorMessage(raw);
    response.status(HttpStatus.INTERNAL_SERVER_ERROR).json({
      statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
      message,
    });
  }
}
