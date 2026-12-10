import { CmsAdminChrome } from "@/components/admin/CmsAdminChrome";
import { loadGlobals } from "@/lib/cms/load";
import { GlobalsEditor } from "./GlobalsEditor";

export const metadata = { title: "CMS globals" };

export default function AdminGlobalsPage() {
  return (
    <CmsAdminChrome active="/admin/content/globals">
      <GlobalsEditor initial={loadGlobals()} />
    </CmsAdminChrome>
  );
}
