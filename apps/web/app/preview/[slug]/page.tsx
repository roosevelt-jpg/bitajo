import type { Metadata } from "next";
import { DraftPreviewClient } from "./DraftPreviewClient";

export const metadata: Metadata = {
  title: { absolute: "Draft preview · BITAJO CMS" },
  robots: { index: false, follow: false },
};

export default async function DraftPreviewPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  return <DraftPreviewClient slug={slug} />;
}
