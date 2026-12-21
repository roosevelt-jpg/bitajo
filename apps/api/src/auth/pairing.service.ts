import {
  BadRequestException,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from "@nestjs/common";
import { createHash, randomBytes } from "crypto";
import { PrismaService } from "../prisma/prisma.service";

const TTL_MS = 3 * 60_000;

function hashSecret(secret: string) {
  return createHash("sha256").update(secret).digest("hex");
}

@Injectable()
export class PairingService {
  constructor(private readonly prisma: PrismaService) {}

  async start(purpose: "signup" | "login") {
    const secret = randomBytes(18).toString("base64url");
    const row = await this.prisma.authPairing.create({
      data: {
        secretHash: hashSecret(secret),
        purpose,
        status: "pending",
        expiresAt: new Date(Date.now() + TTL_MS),
      },
    });
    return {
      id: row.id,
      secret,
      purpose,
      expiresAt: row.expiresAt.toISOString(),
    };
  }

  async poll(id: string, secret: string) {
    const row = await this.require(id, secret);
    if (row.expiresAt.getTime() < Date.now()) {
      throw new UnauthorizedException("Pairing expired");
    }
    if (row.status !== "ready" || !row.idToken) {
      return { status: row.status, purpose: row.purpose };
    }
    const consumed = await this.prisma.authPairing.update({
      where: { id: row.id },
      data: {
        status: "consumed",
        consumedAt: new Date(),
        idToken: null,
        refreshToken: null,
      },
    });
    return {
      status: "ready",
      purpose: consumed.purpose,
      userId: row.userId,
      idToken: row.idToken,
      refreshToken: row.refreshToken,
    };
  }

  async complete(input: {
    id: string;
    secret: string;
    userId: string;
    idToken: string;
    refreshToken?: string;
  }) {
    const row = await this.require(input.id, input.secret);
    if (row.expiresAt.getTime() < Date.now()) {
      throw new UnauthorizedException("Pairing expired");
    }
    if (row.status === "consumed") {
      throw new BadRequestException("Pairing already used");
    }
    await this.prisma.authPairing.update({
      where: { id: row.id },
      data: {
        status: "ready",
        userId: input.userId,
        idToken: input.idToken,
        refreshToken: input.refreshToken ?? null,
      },
    });
    return { ok: true, purpose: row.purpose };
  }

  private async require(id: string, secret: string) {
    const row = await this.prisma.authPairing.findUnique({ where: { id } });
    if (!row || row.secretHash !== hashSecret(secret)) {
      throw new NotFoundException("Pairing not found");
    }
    return row;
  }
}
