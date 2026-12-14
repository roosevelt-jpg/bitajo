-- ETH as a ledger/convert asset; expansion fiat on the ledger (rails stay flag-off).
ALTER TYPE "AssetCode" ADD VALUE IF NOT EXISTS 'ETH';
ALTER TYPE "AssetCode" ADD VALUE IF NOT EXISTS 'KES';
ALTER TYPE "AssetCode" ADD VALUE IF NOT EXISTS 'ZAR';
ALTER TYPE "AssetCode" ADD VALUE IF NOT EXISTS 'UGX';
ALTER TYPE "AssetCode" ADD VALUE IF NOT EXISTS 'RWF';
