import { CmsAdminChrome } from "@/components/admin/CmsAdminChrome";
import { readPromosConfig } from "@/lib/cms/promos-store";
import { PromosEditor } from "./PromosEditor";

export const metadata = { title: "Promos & bonuses" };
export const dynamic = "force-dynamic";

export default function AdminPromosPage() {
  return (
    <CmsAdminChrome active="/admin/content/promos">
      <PromosEditor initial={readPromosConfig()} />
    </CmsAdminChrome>
  );
}
