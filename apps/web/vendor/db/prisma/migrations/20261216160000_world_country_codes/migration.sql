-- Expand residency country to any ISO 3166-1 alpha-2 code (TEXT).
-- Convert every CountryCode enum column, then drop the enum type.

ALTER TABLE "User" ALTER COLUMN "countryCode" TYPE TEXT USING ("countryCode"::text);
ALTER TABLE "KycCase" ALTER COLUMN "countryCode" TYPE TEXT USING ("countryCode"::text);
ALTER TABLE "Deposit" ALTER COLUMN "countryCode" TYPE TEXT USING ("countryCode"::text);
ALTER TABLE "Payout" ALTER COLUMN "countryCode" TYPE TEXT USING ("countryCode"::text);
ALTER TABLE "BankAccount" ALTER COLUMN "countryCode" TYPE TEXT USING ("countryCode"::text);
ALTER TABLE "VirtualAccount" ALTER COLUMN "countryCode" TYPE TEXT USING ("countryCode"::text);
ALTER TABLE "WebhookEvent" ALTER COLUMN "countryCode" TYPE TEXT USING ("countryCode"::text);
ALTER TABLE "FeatureFlag" ALTER COLUMN "countryCode" TYPE TEXT USING ("countryCode"::text);
ALTER TABLE "GiftCardOrder" ALTER COLUMN "countryCode" TYPE TEXT USING ("countryCode"::text);
ALTER TABLE "BillPayment" ALTER COLUMN "countryCode" TYPE TEXT USING ("countryCode"::text);
ALTER TABLE "VirtualCard" ALTER COLUMN "countryCode" TYPE TEXT USING ("countryCode"::text);
ALTER TABLE "Organization" ALTER COLUMN "countryCode" TYPE TEXT USING ("countryCode"::text);
ALTER TABLE "KybCase" ALTER COLUMN "countryCode" TYPE TEXT USING ("countryCode"::text);
ALTER TABLE "SupportTicket" ALTER COLUMN "countryCode" TYPE TEXT USING ("countryCode"::text);
ALTER TABLE "CountryChangeRequest" ALTER COLUMN "fromCountry" TYPE TEXT USING ("fromCountry"::text);
ALTER TABLE "CountryChangeRequest" ALTER COLUMN "toCountry" TYPE TEXT USING ("toCountry"::text);

DROP TYPE "CountryCode";
