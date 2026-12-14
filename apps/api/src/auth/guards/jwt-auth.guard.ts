import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
  ServiceUnavailableException,
  UnauthorizedException,
} from "@nestjs/common";
import { Reflector } from "@nestjs/core";
import { JwtService } from "@nestjs/jwt";
import { IS_PUBLIC_KEY } from "../decorators/public.decorator";
import type { AuthUser } from "../decorators/current-user.decorator";
import { SupabaseAuthService } from "../supabase-auth.service";
import { supabaseJwtConfigured } from "../supabase-jwt";
import { FirebaseAuthService } from "../firebase-auth.service";
import {
  firebaseAuthConfigured,
  looksLikeFirebaseIdToken,
} from "../firebase-id-token";

@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(
    private readonly jwt: JwtService,
    private readonly reflector: Reflector,
    private readonly supabaseAuth: SupabaseAuthService,
    private readonly firebaseAuth: FirebaseAuthService,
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

    if (looksLikeFirebaseIdToken(token) && !firebaseAuthConfigured()) {
      throw new ServiceUnavailableException(
        "Firebase Auth is not configured on this API",
      );
    }

    // Dual-path: wallet JWT (legacy sessions), then Firebase ID token, then Supabase.
    const bitajo = await this.tryBitajoJwt(token);
    if (bitajo) {
      req.user = bitajo;
    } else {
      const firebase = await this.tryFirebaseIdToken(token);
      if (firebase) {
        req.user = firebase;
      } else {
        const supabase = await this.trySupabaseJwt(token);
        if (!supabase) {
          throw new UnauthorizedException("Invalid or expired access token");
        }
        req.user = supabase;
      }
    }

    this.assertUserIdMatch(req.user.userId, req.body?.userId, "body.userId");
    this.assertUserIdMatch(req.user.userId, req.params?.userId, "path.userId");

    return true;
  }

  private async tryBitajoJwt(token: string): Promise<AuthUser | null> {
    try {
      const payload = await this.jwt.verifyAsync<{
        sub?: string;
        deviceId?: string;
      }>(token);
      if (!payload.sub) return null;
      return { userId: payload.sub, deviceId: payload.deviceId };
    } catch {
      return null;
    }
  }

  private async tryFirebaseIdToken(token: string): Promise<AuthUser | null> {
    if (!firebaseAuthConfigured()) return null;
    if (!looksLikeFirebaseIdToken(token)) return null;
    try {
      const claims = await this.firebaseAuth.verifyIdToken(token);
      const userId = await this.firebaseAuth.resolveUserId(claims);
      if (!userId) {
        throw new UnauthorizedException(
          "Firebase user not linked — POST /auth/firebase/ensure first",
        );
      }
      return { userId };
    } catch (err) {
      if (err instanceof UnauthorizedException) throw err;
      if (err instanceof ServiceUnavailableException) throw err;
      throw new UnauthorizedException("Invalid or expired Firebase ID token");
    }
  }

  private async trySupabaseJwt(token: string): Promise<AuthUser | null> {
    if (!supabaseJwtConfigured()) return null;
    try {
      const claims = await this.supabaseAuth.verifyAccessToken(token);
      const userId = await this.supabaseAuth.resolveBitajoUserId(claims);
      if (!userId) {
        throw new UnauthorizedException(
          "Supabase user not linked — POST /auth/supabase/ensure first",
        );
      }
      return { userId };
    } catch (err) {
      if (err instanceof UnauthorizedException) throw err;
      return null;
    }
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
