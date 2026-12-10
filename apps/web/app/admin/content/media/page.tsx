import { CmsAdminChrome } from "@/components/admin/CmsAdminChrome";
import { MediaLibraryClient } from "./MediaLibraryClient";

export const metadata = { title: "Media library" };

export default function AdminMediaPage() {
  return (
    <CmsAdminChrome active="/admin/content/media">
      <div className="pagettl">
        <div>
          <h1>Media library</h1>
          <p>Seeded assets with replace, reset-to-default, and version history.</p>
        </div>
      </div>
      <MediaLibraryClient />
    </CmsAdminChrome>
  );
}
