import { CmsAdminChrome } from "@/components/admin/CmsAdminChrome";
import { readPricingConfig } from "@/lib/cms/pricing-store";
import { PricingEditor } from "./PricingEditor";

export const metadata = { title: "Pricing & FX" };
export const dynamic = "force-dynamic";

export default function AdminPricingPage() {
  const config = readPricingConfig();
  return (
    <CmsAdminChrome active="/admin/content/pricing">
      <PricingEditor initial={config} />
    </CmsAdminChrome>
  );
}
