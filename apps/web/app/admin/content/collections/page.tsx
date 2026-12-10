import { CmsAdminChrome } from "@/components/admin/CmsAdminChrome";
import { CollectionsEditor } from "./CollectionsEditor";

export const metadata = { title: "CMS collections" };

export default function AdminCollectionsPage() {
  return (
    <CmsAdminChrome active="/admin/content/collections">
      <CollectionsEditor />
    </CmsAdminChrome>
  );
}
