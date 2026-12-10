import { CmsAdminChrome } from "@/components/admin/CmsAdminChrome";
import { StringsEditor } from "./StringsEditor";

export const metadata = { title: "UI strings" };

export default function AdminUiStringsPage() {
  return (
    <CmsAdminChrome active="/admin/content/strings">
      <StringsEditor />
    </CmsAdminChrome>
  );
}
