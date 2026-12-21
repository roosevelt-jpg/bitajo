import { Injectable, OnModuleDestroy, OnModuleInit, Logger } from "@nestjs/common";
import { PrismaClient } from "@bitajo/db";
import { ensureAccountSchema } from "./account-schema";
import { hydrateOpsConfig } from "../ops/ops-config-store";

@Injectable()
export class PrismaService extends PrismaClient implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(PrismaService.name);

  async onModuleInit() {
    try {
      await this.$connect();
      this.logger.log("Connected to Postgres");
      await ensureAccountSchema(this);
      await hydrateOpsConfig(this);
    } catch (err) {
      this.logger.warn(
        `Postgres schema ensure skipped at boot: ${(err as Error).message}`,
      );
    }
  }

  async onModuleDestroy() {
    await this.$disconnect();
  }
}
