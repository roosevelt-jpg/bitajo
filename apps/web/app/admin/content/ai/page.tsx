import { CmsAdminChrome } from "@/components/admin/CmsAdminChrome";
import { aiLiveAvailable, readAiConfig } from "@/lib/cms/ai-store";
import { AiAdminClient } from "./AiAdminClient";

export const metadata = { title: "Ask AI" };
export const dynamic = "force-dynamic";

export default function AdminAiPage() {
  return (
    <CmsAdminChrome active="/admin/content/ai">
      <AiAdminClient initial={readAiConfig()} liveAvailable={aiLiveAvailable()} />
    </CmsAdminChrome>
  );
}
