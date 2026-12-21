"use client";

import { useEffect, useRef, useState } from "react";

export function ScaledAppViewport({
  src,
  title,
  loading = "lazy",
}: {
  src: string;
  title: string;
  loading?: "lazy" | "eager";
}) {
  const viewportRef = useRef<HTMLDivElement>(null);
  const [frame, setFrame] = useState({ scale: 0.55, height: 844 });

  useEffect(() => {
    const viewport = viewportRef.current;
    if (!viewport) return;
    const update = () => {
      const scale = viewport.clientWidth / 390;
      setFrame({ scale, height: Math.max(640, Math.round(viewport.clientHeight / scale)) });
    };
    update();
    const observer = new ResizeObserver(update);
    observer.observe(viewport);
    return () => observer.disconnect();
  }, []);

  return (
    <div className="app-screen-viewport" ref={viewportRef}>
      <iframe
        src={src}
        title={title}
        tabIndex={-1}
        loading={loading}
        style={{ height: frame.height, transform: `scale(${frame.scale})` }}
      />
    </div>
  );
}

export function ScaledAppFrame({ src, title }: { src: string; title: string }) {
  return (
    <div className="app-screen-phone">
      <ScaledAppViewport src={src} title={title} />
    </div>
  );
}
