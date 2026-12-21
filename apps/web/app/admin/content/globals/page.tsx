import { CmsAdminChrome } from "@/components/admin/CmsAdminChrome";
import { loadGlobalsLive } from "@/lib/cms/load";
import { GlobalsEditor } from "./GlobalsEditor";

export const metadata = { title: "CMS globals" };

export default async function AdminGlobalsPage() {
  return (
    <CmsAdminChrome active="/admin/content/globals">
      <GlobalsEditor initial={await loadGlobalsLive()} />
    </CmsAdminChrome>
  );
}
