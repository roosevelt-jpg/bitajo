"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";
import type { CountryCode } from "libphonenumber-js";
import { CountryFlag } from "@/components/ui/CountryFlag";
import {
  defaultPhoneIso,
  filterPhoneCountries,
  findPhoneCountry,
  stripDialCodePrefix,
  toE164,
  type PhoneCountry,
} from "@/lib/phone-countries";

type Props = {
  /** Launch-market home country (NG/GH) — seeds default dial code only. */
  homeCountry?: string | null;
  /** Full E.164 value emitted to the parent / API. */
  value: string;
  onChange: (e164: string) => void;
  required?: boolean;
  id?: string;
  name?: string;
};

export function PhoneCountrySelect({
  homeCountry,
  value,
  onChange,
  required,
  id,
  name,
}: Props) {
  const listId = useId();
  const rootRef = useRef<HTMLDivElement>(null);
  const [iso, setIso] = useState<CountryCode>(() => defaultPhoneIso(homeCountry));
  const [national, setNational] = useState("");
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");

  const selected = findPhoneCountry(iso) ?? findPhoneCountry("NG")!;

  const filtered = useMemo(() => filterPhoneCountries(query), [query]);

  useEffect(() => {
    setIso(defaultPhoneIso(homeCountry));
    setNational("");
    onChange(toE164(defaultPhoneIso(homeCountry), ""));
    // Intentionally only when home country changes (first lock from /country).
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [homeCountry]);

  useEffect(() => {
    function onDoc(e: MouseEvent) {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener("mousedown", onDoc);
    return () => document.removeEventListener("mousedown", onDoc);
  }, []);

  function emit(nextIso: CountryCode, nextNational: string) {
    onChange(toE164(nextIso, nextNational));
  }

  function pick(c: PhoneCountry) {
    setIso(c.iso);
    const stripped = stripDialCodePrefix(national, c.dialCode);
    setNational(stripped);
    emit(c.iso, stripped);
    setOpen(false);
    setQuery("");
  }

  function onNationalChange(raw: string) {
    const stripped = stripDialCodePrefix(raw, selected.dialCode);
    setNational(stripped);
    emit(iso, stripped);
  }

  return (
    <div className="phone-field" ref={rootRef}>
      <div className="inputgrp phone-inputgrp">
        <button
          type="button"
          className="addon phone-prefix-btn"
          aria-haspopup="listbox"
          aria-expanded={open}
          aria-controls={listId}
          onClick={() => setOpen((v) => !v)}
        >
          <CountryFlag iso={selected.iso} title={selected.name} className="phone-flag" />
          <span className="phone-dial">{selected.dialCode}</span>
          <span className="phone-caret" aria-hidden>
            ▾
          </span>
        </button>
        <input
          id={id}
          name={name}
          type="tel"
          inputMode="tel"
          autoComplete="tel-national"
          required={required}
          placeholder="Phone number"
          value={national}
          onChange={(e) => onNationalChange(e.target.value)}
          aria-label="Phone number"
        />
        {/* Hidden E.164 for form posts / debugging */}
        <input type="hidden" name={name ? `${name}_e164` : undefined} value={value} readOnly />
      </div>
      {open ? (
        <div className="phone-dropdown" role="listbox" id={listId}>
          <input
            className="phone-search"
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search country or code"
            aria-label="Search countries"
            autoFocus
          />
          <ul className="phone-list">
            {filtered.map((c) => (
              <li key={c.iso}>
                <button
                  type="button"
                  role="option"
                  aria-selected={c.iso === iso}
                  className={c.iso === iso ? "on" : undefined}
                  onClick={() => pick(c)}
                >
                  <CountryFlag iso={c.iso} title={c.name} />
                  <span className="phone-name">{c.name}</span>
                  <span className="phone-code muted">{c.dialCode}</span>
                </button>
              </li>
            ))}
            {filtered.length === 0 ? (
              <li className="phone-empty muted">No countries match</li>
            ) : null}
          </ul>
        </div>
      ) : null}
    </div>
  );
}
