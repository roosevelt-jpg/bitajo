import { CmsAdminChrome } from "@/components/admin/CmsAdminChrome";
import { MobileCmsClient } from "./MobileCmsClient";

export const metadata = { title: "Mobile app CMS" };

export default function AdminMobileCmsPage() {
  return (
    <CmsAdminChrome active="/admin/content/mobile">
      <MobileCmsClient />
    </CmsAdminChrome>
  );
}
