import type { ReactNode } from "react";

export function PhoneDevice({
  children,
  label,
  className,
}: {
  children: ReactNode;
  label: string;
  className?: string;
}) {
  return (
    <div className={className ? `hero-device ${className}` : "hero-device"} role="img" aria-label={label}>
      <span className="hero-device-key hero-device-silent" aria-hidden />
      <span className="hero-device-key hero-device-volup" aria-hidden />
      <span className="hero-device-key hero-device-voldown" aria-hidden />
      <span className="hero-device-key hero-device-power" aria-hidden />
      <div className="hero-device-rail">
        <div className="hero-device-screen">
          {children}
          <span className="hero-device-island" aria-hidden />
        </div>
      </div>
    </div>
  );
}
