-- Expansion org countries for Business API (KE/ZA/UG/RW).
-- AssetCode stays NGN/GHS/USD/crypto for the live ledger; expansion sandbox
-- payouts settle in USD until corridor rails are promoted.
ALTER TYPE "CountryCode" ADD VALUE IF NOT EXISTS 'KE';
ALTER TYPE "CountryCode" ADD VALUE IF NOT EXISTS 'ZA';
ALTER TYPE "CountryCode" ADD VALUE IF NOT EXISTS 'UG';
ALTER TYPE "CountryCode" ADD VALUE IF NOT EXISTS 'RW';
