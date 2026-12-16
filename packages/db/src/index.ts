export { PrismaClient, Prisma } from "@prisma/client";
export type * from "@prisma/client";

/** ISO 3166-1 alpha-2 country code stored as TEXT after world-country migration. */
export type CountryCode = string;
