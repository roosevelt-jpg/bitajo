import { CmsAdminChrome } from "@/components/admin/CmsAdminChrome";
import { listCmsAudit } from "@/lib/cms/cms-audit";
import { listNotifyOutbox, readNotifyConfig } from "@/lib/cms/notify-store";
import { SecurityNotifyEditor } from "./SecurityNotifyEditor";

export const metadata = { title: "Security & emails" };
export const dynamic = "force-dynamic";

export default function AdminSecurityNotifyPage() {
  return (
    <CmsAdminChrome active="/admin/content/security">
      <SecurityNotifyEditor
        initialConfig={readNotifyConfig()}
        initialOutbox={listNotifyOutbox(40)}
        initialAudit={listCmsAudit(40)}
      />
    </CmsAdminChrome>
  );
}
