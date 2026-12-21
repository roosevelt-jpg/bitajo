"use client";

import { useState } from "react";

function CopyBtn({ value, label }: { value: string; label: string }) {
  const [done, setDone] = useState(false);
  return (
    <button
      type="button"
      className="copybtn"
      onClick={() => {
        void navigator.clipboard.writeText(value).then(() => {
          setDone(true);
          window.setTimeout(() => setDone(false), 1200);
        });
      }}
    >
      {done ? "Copied" : label}
    </button>
  );
}

function FieldRows({ value, prefix }: { value: unknown; prefix: string }) {
  if (value === null || typeof value !== "object") {
    const text = JSON.stringify(value);
    return (
      <div className="json-field">
        <code>{prefix || "value"}</code>
        <span>{text}</span>
        <CopyBtn value={text} label="Copy" />
      </div>
    );
  }
  if (Array.isArray(value)) {
    return (
      <>
        {value.map((item, i) => (
          <FieldRows key={`${prefix}[${i}]`} value={item} prefix={`${prefix}[${i}]`} />
        ))}
      </>
    );
  }
  return (
    <>
      {Object.entries(value as Record<string, unknown>).map(([key, child]) => {
        const path = prefix ? `${prefix}.${key}` : key;
        if (child !== null && typeof child === "object") {
          return (
            <div key={path} className="json-nest">
              <div className="json-field">
                <code>{path}</code>
                <CopyBtn value={JSON.stringify(child, null, 2)} label="Copy" />
              </div>
              <FieldRows value={child} prefix={path} />
            </div>
          );
        }
        const text = typeof child === "string" ? child : JSON.stringify(child);
        return (
          <div key={path} className="json-field">
            <code>{path}</code>
            <span>{text}</span>
            <CopyBtn value={text} label="Copy" />
          </div>
        );
      })}
    </>
  );
}

export function JsonCopyBlock({ label, value }: { label: string; value: unknown }) {
  const pretty = JSON.stringify(value, null, 2);
  return (
    <div className="json-block">
      <div className="row between" style={{ marginBottom: 6 }}>
        <div className="small muted" style={{ fontWeight: 700 }}>
          {label}
        </div>
        <CopyBtn value={pretty} label="Copy JSON" />
      </div>
      <pre className="json-pre">{pretty}</pre>
      <div className="json-fields">
        <FieldRows value={value} prefix="" />
      </div>
    </div>
  );
}
