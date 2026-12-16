"use client";

import type { ReactNode } from "react";

/** Recognizable brand marks for billers and gift cards. */

type LogoProps = { size?: number; title?: string };

function Frame({
  size = 36,
  bg,
  children,
  title,
}: {
  size?: number;
  bg: string;
  children: ReactNode;
  title?: string;
}) {
  return (
    <span
      className="avatar"
      title={title}
      style={{
        width: size,
        height: size,
        background: bg,
        color: "#fff",
        borderRadius: 10,
        overflow: "hidden",
        flex: "none",
      }}
    >
      {children}
    </span>
  );
}

export function MtnLogo({ size = 36, title = "MTN" }: LogoProps) {
  return (
    <Frame size={size} bg="#ffcc00" title={title}>
      <svg width={size * 0.72} height={size * 0.72} viewBox="0 0 40 40" aria-hidden>
        <circle cx="20" cy="20" r="18" fill="#000" />
        <text
          x="20"
          y="24"
          textAnchor="middle"
          fontFamily="Arial Black,Arial,sans-serif"
          fontSize="11"
          fontWeight="800"
          fill="#ffcc00"
        >
          MTN
        </text>
      </svg>
    </Frame>
  );
}

export function TelecelLogo({ size = 36, title = "Telecel" }: LogoProps) {
  return (
    <Frame size={size} bg="#e60000" title={title}>
      <svg width={size * 0.72} height={size * 0.72} viewBox="0 0 40 40" aria-hidden>
        <path d="M8 28c6-14 18-18 24-18-4 8-6 18-8 28H8z" fill="#fff" />
        <circle cx="28" cy="12" r="4" fill="#fff" />
      </svg>
    </Frame>
  );
}

export function EcgLogo({ size = 36, title = "ECG" }: LogoProps) {
  return (
    <Frame size={size} bg="#0b6e4f" title={title}>
      <svg width={size * 0.7} height={size * 0.7} viewBox="0 0 40 40" aria-hidden>
        <path d="M22 4L10 22h8l-2 14 14-20h-8l2-12z" fill="#ffe566" />
      </svg>
    </Frame>
  );
}

export function AirtelLogo({ size = 36, title = "Airtel" }: LogoProps) {
  return (
    <Frame size={size} bg="#ed1c24" title={title}>
      <svg width={size * 0.72} height={size * 0.72} viewBox="0 0 40 40" aria-hidden>
        <path d="M20 6c8 0 14 6 14 14S28 34 20 34 6 28 6 20 12 6 20 6z" fill="none" stroke="#fff" strokeWidth="3" />
        <path d="M14 26c3-8 9-12 14-12" fill="none" stroke="#fff" strokeWidth="3" strokeLinecap="round" />
      </svg>
    </Frame>
  );
}

export function DstvLogo({ size = 36, title = "DStv" }: LogoProps) {
  return (
    <Frame size={size} bg="#0054a6" title={title}>
      <span style={{ font: `800 ${Math.max(9, size * 0.28)}px/1 Arial,sans-serif`, letterSpacing: "-0.04em" }}>
        DStv
      </span>
    </Frame>
  );
}

export function GotvLogo({ size = 36, title = "GOtv" }: LogoProps) {
  return (
    <Frame size={size} bg="#e36c0a" title={title}>
      <span style={{ font: `800 ${Math.max(9, size * 0.28)}px/1 Arial,sans-serif` }}>GOtv</span>
    </Frame>
  );
}

export function IkedcLogo({ size = 36, title = "IKEDC" }: LogoProps) {
  return (
    <Frame size={size} bg="#1a5fb4" title={title}>
      <svg width={size * 0.7} height={size * 0.7} viewBox="0 0 40 40" aria-hidden>
        <path d="M22 4L10 22h8l-2 14 14-20h-8l2-12z" fill="#fff" />
      </svg>
    </Frame>
  );
}

export function billerLogo(name: string, size = 36) {
  const lower = name.toLowerCase();
  if (lower.includes("mtn")) return <MtnLogo size={size} title={name} />;
  if (lower.includes("telecel") || lower.includes("vodafone")) return <TelecelLogo size={size} title={name} />;
  if (lower.includes("ecg")) return <EcgLogo size={size} title={name} />;
  if (lower.includes("airtel")) return <AirtelLogo size={size} title={name} />;
  if (lower.includes("dstv")) return <DstvLogo size={size} title={name} />;
  if (lower.includes("gotv")) return <GotvLogo size={size} title={name} />;
  if (lower.includes("ikedc")) return <IkedcLogo size={size} title={name} />;
  return (
    <Frame size={size} bg="#2433ff" title={name}>
      <span style={{ font: `800 ${Math.max(10, size * 0.32)}px/1 Arial,sans-serif` }}>
        {name.slice(0, 2).toUpperCase()}
      </span>
    </Frame>
  );
}
