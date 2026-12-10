import Image from "next/image";
import { getMediaAsset } from "@/lib/cms/media-store";

export function CmsImage({
  assetKey,
  className,
  fill,
  width,
  height,
  priority,
}: {
  assetKey: string;
  className?: string;
  fill?: boolean;
  width?: number;
  height?: number;
  priority?: boolean;
}) {
  const asset = getMediaAsset(assetKey);
  if (!asset) {
    return (
      <div
        className={className}
        style={{
          background: "var(--brand-soft)",
          display: "grid",
          placeItems: "center",
          minHeight: 120,
          color: "var(--brand)",
          fontWeight: 700,
        }}
      >
        {assetKey}
      </div>
    );
  }

  const w = width ?? asset.width ?? 800;
  const h = height ?? asset.height ?? 500;

  if (fill) {
    return (
      <Image
        src={asset.url}
        alt={asset.alt}
        fill
        className={className}
        priority={priority}
        unoptimized={asset.mime === "image/svg+xml"}
      />
    );
  }

  return (
    <Image
      src={asset.url}
      alt={asset.alt}
      width={w}
      height={h}
      className={className}
      priority={priority}
      unoptimized={asset.mime === "image/svg+xml"}
    />
  );
}
