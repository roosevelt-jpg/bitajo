import { SetMetadata } from "@nestjs/common";

export const IS_PUBLIC_KEY = "isPublic";
/** Skip JWT AuthGuard — use for signup/login, health, inbound webhooks, B2B sandbox. */
export const Public = () => SetMetadata(IS_PUBLIC_KEY, true);
