import { Injectable, Logger, OnModuleDestroy, OnModuleInit } from "@nestjs/common";
import { SavingsService } from "./savings.service";

/** Lightweight in-process savings cron — no external worker required for MVP. */
@Injectable()
export class SavingsScheduler implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(SavingsScheduler.name);
  private timer: NodeJS.Timeout | null = null;

  constructor(private readonly savings: SavingsService) {}

  onModuleInit() {
    if (process.env.SAVINGS_SCHEDULER === "0") {
      this.logger.log("Savings scheduler disabled (SAVINGS_SCHEDULER=0)");
      return;
    }
    const ms = Number(process.env.SAVINGS_SCHEDULER_MS ?? 60_000);
    this.timer = setInterval(() => {
      void this.tick();
    }, Number.isFinite(ms) && ms >= 10_000 ? ms : 60_000);
    // Avoid keeping process alive solely for the timer in some runtimes
    this.timer.unref?.();
    this.logger.log(`Savings scheduler started (every ${ms}ms)`);
  }

  onModuleDestroy() {
    if (this.timer) clearInterval(this.timer);
  }

  private async tick() {
    try {
      const res = await this.savings.runAllDue();
      if (res.ran > 0) {
        this.logger.log(`Savings sweep ran ${res.ran} plan(s)`);
      }
    } catch (err) {
      this.logger.warn(
        `Savings sweep failed: ${err instanceof Error ? err.message : String(err)}`,
      );
    }
  }
}
