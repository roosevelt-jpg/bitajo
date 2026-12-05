-- CreateEnum
CREATE TYPE "StaffRole" AS ENUM ('VIEWER', 'ANALYST', 'ADMIN');

-- AlterTable
ALTER TABLE "User" ADD COLUMN "staffRole" "StaffRole";

-- CreateIndex
CREATE INDEX "User_staffRole_idx" ON "User"("staffRole");
