import { Redirect } from "expo-router";

/** Legacy route — multi-step KYC starts at kyc-intro. */
export default function KycRedirect() {
  return <Redirect href="/kyc-intro" />;
}
