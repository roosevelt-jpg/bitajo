import { Module } from "@nestjs/common";
import { JwtModule } from "@nestjs/jwt";
import { AuthController } from "./auth.controller";
import { AuthService } from "./auth.service";
import { PinService } from "./pin.service";
import { JwtAuthGuard } from "./guards/jwt-auth.guard";
import { SupabaseAuthService } from "./supabase-auth.service";

@Module({
  imports: [
    JwtModule.register({
      global: true,
      secret: process.env.JWT_ACCESS_SECRET ?? "dev-access-secret-change-me-32chars",
      signOptions: { expiresIn: "15m" },
    }),
  ],
  controllers: [AuthController],
  providers: [AuthService, PinService, SupabaseAuthService, JwtAuthGuard],
  exports: [AuthService, PinService, SupabaseAuthService, JwtAuthGuard],
})
export class AuthModule {}
