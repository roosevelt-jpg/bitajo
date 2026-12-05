import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from "@nestjs/common";

/**
 * Ops staff gate: require `x-ops-key` matching OPS_API_KEY when set.
 * When OPS_API_KEY is unset (local/dev), JWT alone is enough (still AuthZ-protected).
 */
@Injectable()
export class OpsAuthGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const expected = process.env.OPS_API_KEY?.trim();
    if (!expected) return true;
    const req = context.switchToHttp().getRequest<{
      headers: Record<string, string | undefined>;
    }>();
    const provided =
      req.headers["x-ops-key"]?.trim() ||
      (req.headers.authorization ?? "").replace(/^Bearer\s+/i, "").trim();
    if (provided !== expected) {
      throw new UnauthorizedException("Valid ops staff key required");
    }
    return true;
  }
}
