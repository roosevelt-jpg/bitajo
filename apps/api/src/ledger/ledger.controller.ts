import { Controller, Get, Param } from "@nestjs/common";
import { LedgerService } from "./ledger.service";

@Controller("ledger")
export class LedgerController {
  constructor(private readonly ledger: LedgerService) {}

  @Get("accounts/:id/balance")
  async balance(@Param("id") id: string) {
    const minor = await this.ledger.getAccountBalance(id);
    return { ledgerAccountId: id, balanceMinor: minor.toString() };
  }
}
