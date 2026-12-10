import { Redirect } from "expo-router";

/** Legacy route — send-to-address lives at /send-crypto. */
export default function CryptoWithdrawRedirect() {
  return <Redirect href="/send-crypto" />;
}
