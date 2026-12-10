import Image from "next/image";
import { getMediaAsset } from "@/lib/cms/media-store";

export function CmsImage({
  assetKey,
  className,
  fill,
  width,
  height,
  priority,
  sizes,
}: {
  assetKey: string;
  className?: string;
  fill?: boolean;
  width?: number;
  height?: number;
  priority?: boolean;
  /** Responsive sizes hint — defaults cover marketing hero/content bands. */
  sizes?: string;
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

  const responsiveSizes =
    sizes ?? (fill ? "(max-width: 768px) 100vw, 50vw" : "(max-width: 768px) 100vw, 800px");

  if (fill) {
    return (
      <Image
        src={asset.url}
        alt={asset.alt || assetKey}
        fill
        sizes={responsiveSizes}
        className={className}
        priority={priority}
        unoptimized={asset.mime === "image/svg+xml"}
      />
    );
  }

  return (
    <Image
      src={asset.url}
      alt={asset.alt || assetKey}
      width={w}
      height={h}
      sizes={responsiveSizes}
      className={className}
      priority={priority}
      unoptimized={asset.mime === "image/svg+xml"}
    />
  );
}
