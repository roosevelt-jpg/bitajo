import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from "@nestjs/common";
import { Reflector } from "@nestjs/core";
import { JwtService } from "@nestjs/jwt";
import { IS_PUBLIC_KEY } from "../decorators/public.decorator";
import type { AuthUser } from "../decorators/current-user.decorator";

@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(
    private readonly jwt: JwtService,
    private readonly reflector: Reflector,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (isPublic) return true;

    const req = context.switchToHttp().getRequest<{
      headers: { authorization?: string };
      body?: Record<string, unknown>;
      params?: Record<string, string>;
      user?: AuthUser;
    }>();

    const header = req.headers.authorization ?? "";
    const token = header.startsWith("Bearer ")
      ? header.slice("Bearer ".length).trim()
      : "";
    if (!token) {
      throw new UnauthorizedException("Bearer access token required");
    }

    let payload: { sub?: string; deviceId?: string };
    try {
      payload = await this.jwt.verifyAsync(token);
    } catch {
      throw new UnauthorizedException("Invalid or expired access token");
    }

    if (!payload.sub) {
      throw new UnauthorizedException("Invalid token subject");
    }

    req.user = { userId: payload.sub, deviceId: payload.deviceId };

    this.assertUserIdMatch(req.user.userId, req.body?.userId, "body.userId");
    this.assertUserIdMatch(req.user.userId, req.params?.userId, "path.userId");

    return true;
  }

  private assertUserIdMatch(
    authUserId: string,
    candidate: unknown,
    label: string,
  ) {
    if (typeof candidate === "string" && candidate && candidate !== authUserId) {
      throw new ForbiddenException(`${label} does not match authenticated user`);
    }
  }
}
