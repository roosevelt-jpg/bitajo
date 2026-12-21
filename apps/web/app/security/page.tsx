"use client";

import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { AppShell } from "@/components/AppShell";
import { AuthShell } from "@/components/auth/AuthShell";
import { loadCountry } from "@/lib/country";
import { api, deviceFingerprint, loadUserId } from "@/lib/api";
import { LoadingBlock, StatusMessage, SuccessMark } from "@/components/ui";
import { t } from "@/lib/cms/ui-strings";
import {
  ACCENT_PRESETS,
  LOCALES,
  applyAccent,
  loadAccent,
  loadLocale,
  loadLocalProfile,
  saveAccent,
  saveLocale,
  saveLocalProfile,
  type AppLocale,
  type DashboardAccent,
  type LocalProfile,
} from "@/lib/prefs";
import { saveCountry } from "@/lib/country";
import { WORLD_COUNTRIES, worldCountryName } from "@bitajo/shared";

type CountryChange = {
  id: string;
  fromCountry: string;
  toCountry: string;
  status: string;
  checks: { email: boolean; phone: boolean; face: boolean; device: boolean };
};

const COUNTRY_OPTIONS = WORLD_COUNTRIES.map((c) => ({
  code: c.code,
  label: c.name,
}));

function SecurityInner() {
  const router = useRouter();
  const params = useSearchParams();
  const onboard = params.get("onboard") === "1";
  const [country, setCountry] = useState<"NG" | "GH">("GH");
  const [accountCountry, setAccountCountry] = useState("GH");
  const [secret, setSecret] = useState<string | null>(null);
  const [otpauth, setOtpauth] = useState<string | null>(null);
  const [code, setCode] = useState("");
  const [enabled, setEnabled] = useState(false);
  const [pin, setPin] = useState("");
  const [pinSet, setPinSet] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [avatar, setAvatar] = useState<string | null>(null);
  const [photoNote, setPhotoNote] = useState<string | null>(null);
  const [profile, setProfile] = useState<LocalProfile>({ displayName: "", handle: "", phone: "" });
  const [email, setEmail] = useState("");
  const [accent, setAccent] = useState<DashboardAccent>("cobalt");
  const [locale, setLocale] = useState<AppLocale>("en");
  const [prefsNote, setPrefsNote] = useState<string | null>(null);
  const [targetCountry, setTargetCountry] = useState("NG");
  const [countryFilter, setCountryFilter] = useState("");
  const [countryChange, setCountryChange] = useState<CountryChange | null>(null);
  const [emailToken, setEmailToken] = useState("");
  const [phoneOtp, setPhoneOtp] = useState("");
  const [phoneOtpPreview, setPhoneOtpPreview] = useState<string | null>(null);
  const [faceKey, setFaceKey] = useState("");
  const [countryNote, setCountryNote] = useState<string | null>(null);

  useEffect(() => {
    setCountry(loadCountry() ?? "GH");
    setProfile(loadLocalProfile());
    setAccent(loadAccent());
    setLocale(loadLocale());
    applyAccent();
    if (!loadUserId()) router.replace("/login");
    void api.pinStatus().then((r) => setPinSet(r.set)).catch(() => undefined);
    const userId = loadUserId();
    if (userId) {
      void api.profile(userId).then((p) => {
        setAvatar(p.avatarData);
        setEmail(p.email);
        if (p.countryCode) {
          setAccountCountry(p.countryCode);
          if (p.countryCode === "NG" || p.countryCode === "GH") {
            setCountry(p.countryCode);
          }
          const alt = COUNTRY_OPTIONS.find((c) => c.code !== p.countryCode);
          if (alt) setTargetCountry(alt.code);
        }
        if (p.countryChange) setCountryChange(p.countryChange as CountryChange);
        setProfile((prev) => ({
          ...prev,
          handle: p.handle ?? prev.handle,
          phone: p.phone || prev.phone,
        }));
      }).catch(() => undefined);
    }
  }, [router]);

  async function savePhoto(file: File) {
    const userId = loadUserId();
    if (!userId) return;
    setPhotoNote(null);
    try {
      const bitmap = await createImageBitmap(file);
      const scale = Math.min(1, 256 / Math.max(bitmap.width, bitmap.height));
      const canvas = document.createElement("canvas");
      canvas.width = Math.max(1, Math.round(bitmap.width * scale));
      canvas.height = Math.max(1, Math.round(bitmap.height * scale));
      const ctx = canvas.getContext("2d");
      if (!ctx) throw new Error("Could not read that photo");
      ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
      const avatarData = canvas.toDataURL("image/jpeg", 0.82);
      const saved = await api.saveAvatar(userId, avatarData);
      setAvatar(saved.avatarData);
      setPhotoNote("Profile photo saved");
    } catch (err) {
      setPhotoNote(err instanceof Error ? err.message : "Could not save that photo");
    }
  }

  async function enroll() {
    const userId = loadUserId();
    if (!userId) return;
    setPending(true);
    setError(null);
    try {
      const res = await api.enrollTotp(userId);
      setSecret(res.secret);
      setOtpauth(res.otpauth);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Enroll failed");
    } finally {
      setPending(false);
    }
  }

  async function confirm() {
    const userId = loadUserId();
    if (!userId) return;
    setPending(true);
    setError(null);
    try {
      await api.confirmTotp(userId, code);
      setEnabled(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Confirm failed");
    } finally {
      setPending(false);
    }
  }

  async function savePin() {
    const userId = loadUserId();
    if (!userId) return;
    setPending(true);
    setError(null);
    try {
      await api.setPin(userId, pin);
      setPinSet(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "PIN failed");
    } finally {
      setPending(false);
    }
  }

  function continueOnboard() {
    router.push("/onboarding/profile");
  }

  const body = (
    <div className={onboard ? "formbox" : "stackv"} style={onboard ? undefined : { gap: 18, maxWidth: 520 }}>
      {onboard ? <div className="progress"><i style={{ width: "45%" }} /></div> : null}
      <div>
        <h2>{t("auth.security.title")}</h2>
        <p className="muted" style={{ marginTop: 6 }}>
          {t("auth.security.lead")}
        </p>
      </div>

      {!onboard ? (
        <>
          <div className="card soft stackv" style={{ gap: 10 }}>
            <h3 style={{ fontSize: 16 }}>Profile</h3>
            <div className="row" style={{ gap: 10 }}>
              <span className="avatar">{avatar ? <img src={avatar} alt="" /> : "S"}</span>
              <label className="btn btn-ghost">
                Choose photo
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  hidden
                  onChange={(event) => {
                    const file = event.target.files?.[0];
                    if (file) void savePhoto(file);
                  }}
                />
              </label>
            </div>
            {photoNote ? <p className="small muted" style={{ margin: 0 }}>{photoNote}</p> : null}
            <label className="f">
              Display name
              <input
                value={profile.displayName}
                onChange={(e) => setProfile({ ...profile, displayName: e.target.value })}
                placeholder="Your name"
              />
            </label>
            <label className="f">
              @handle
              <input
                value={profile.handle}
                onChange={(e) => setProfile({ ...profile, handle: e.target.value.replace(/[^a-zA-Z0-9_]/g, "").slice(0, 24) })}
                placeholder="sawa_user"
              />
            </label>
            <label className="f">
              Phone
              <input value={profile.phone} readOnly />
              <span className="hint">
                Locked after registration. Contact Sawa admin for an identity-verified change.
              </span>
            </label>
            <label className="f">
              Email
              <input value={email} readOnly />
            </label>
            <button
              className="btn btn-primary"
              type="button"
              onClick={() => {
                void (async () => {
                  const userId = loadUserId();
                  saveLocalProfile(profile);
                  if (userId && profile.handle.trim()) {
                    try {
                      const saved = await api.setHandle(userId, profile.handle);
                      setProfile((prev) => ({ ...prev, handle: saved.handle ?? prev.handle }));
                      setPrefsNote(`@${saved.handle} is live for people payments`);
                    } catch (err) {
                      setError(err instanceof Error ? err.message : "Could not save handle");
                      setPrefsNote("Saved on this device — handle sync failed");
                    }
                  } else {
                    setPrefsNote("Profile details saved on this device");
                  }
                })();
              }}
            >
              Save profile
            </button>
          </div>

          <div className="card soft stackv" style={{ gap: 10 }}>
            <h3 style={{ fontSize: 16 }}>Dashboard colors</h3>
            <p className="muted" style={{ margin: 0 }}>
              Pick an accent for buttons, links, and highlights on your dashboard.
            </p>
            <div className="row" style={{ gap: 8, flexWrap: "wrap" }}>
              {(Object.keys(ACCENT_PRESETS) as DashboardAccent[]).map((key) => (
                <button
                  key={key}
                  type="button"
                  className="btn btn-sm"
                  style={{
                    background: ACCENT_PRESETS[key].brand,
                    color: "#fff",
                    borderColor: accent === key ? "#0b0d17" : "transparent",
                  }}
                  onClick={() => {
                    setAccent(key);
                    saveAccent(key);
                    setPrefsNote(`Accent set to ${ACCENT_PRESETS[key].label}`);
                  }}
                >
                  {ACCENT_PRESETS[key].label}
                </button>
              ))}
            </div>
          </div>

          <div className="card soft stackv" style={{ gap: 10 }}>
            <h3 style={{ fontSize: 16 }}>Language</h3>
            <label className="f">
              App language
              <select
                value={locale}
                onChange={(e) => {
                  const next = e.target.value as AppLocale;
                  setLocale(next);
                  saveLocale(next);
                  setPrefsNote(`Language set to ${LOCALES.find((item) => item.code === next)?.label}`);
                }}
              >
                {LOCALES.map((item) => (
                  <option key={item.code} value={item.code}>
                    {item.label}
                  </option>
                ))}
              </select>
            </label>
            <p className="small muted" style={{ margin: 0 }}>
              Navigation and common labels update immediately. More screens keep English until their copy is translated.
            </p>
          </div>
          {prefsNote ? <StatusMessage kind="ok">{prefsNote}</StatusMessage> : null}

          <div className="card soft stackv" style={{ gap: 10 }}>
            <h3 style={{ fontSize: 16 }}>Account country</h3>
            <p className="muted" style={{ margin: 0 }}>
              Current home country:{" "}
              <b>
                {worldCountryName(accountCountry)} ({accountCountry})
              </b>
              . Any country in the world is supported. Changing country requires email, phone,
              facial verification, and device re-registration. Existing devices are signed out.
            </p>
            {!countryChange || countryChange.status === "APPLIED" ? (
              <>
                <label className="f">
                  Search countries
                  <input
                    value={countryFilter}
                    onChange={(e) => setCountryFilter(e.target.value)}
                    placeholder="Type a country name or code"
                  />
                </label>
                <label className="f">
                  Move to
                  <select
                    value={targetCountry}
                    onChange={(e) => setTargetCountry(e.target.value)}
                  >
                    {COUNTRY_OPTIONS.filter((c) => {
                      if (c.code === accountCountry) return false;
                      const q = countryFilter.trim().toLowerCase();
                      if (!q) return true;
                      return (
                        c.label.toLowerCase().includes(q) ||
                        c.code.toLowerCase().includes(q)
                      );
                    }).map((c) => (
                      <option key={c.code} value={c.code}>
                        {c.label} ({c.code})
                      </option>
                    ))}
                  </select>
                </label>
                <button
                  className="btn btn-primary"
                  type="button"
                  disabled={pending}
                  onClick={() => {
                    void (async () => {
                      const userId = loadUserId();
                      if (!userId) return;
                      setPending(true);
                      setError(null);
                      setCountryNote(null);
                      try {
                        const res = await api.startCountryChange(userId, targetCountry);
                        setCountryChange(res.request as CountryChange);
                        setPhoneOtpPreview(res.phoneOtpPreview ?? null);
                        setCountryNote(res.message);
                      } catch (err) {
                        setError(err instanceof Error ? err.message : "Could not start country change");
                      } finally {
                        setPending(false);
                      }
                    })();
                  }}
                >
                  Start country change
                </button>
              </>
            ) : (
              <>
                <p className="small" style={{ margin: 0 }}>
                  {countryChange.fromCountry} → {countryChange.toCountry} · {countryChange.status}
                </p>
                <ul className="small muted" style={{ margin: 0, paddingLeft: 18 }}>
                  <li>Email {countryChange.checks.email ? "✓" : "○"}</li>
                  <li>Phone {countryChange.checks.phone ? "✓" : "○"}</li>
                  <li>Face {countryChange.checks.face ? "✓" : "○"}</li>
                  <li>Device {countryChange.checks.device ? "✓" : "○"}</li>
                </ul>
                {!countryChange.checks.email ? (
                  <label className="f">
                    Email token (from your inbox)
                    <div className="row" style={{ gap: 8 }}>
                      <input
                        value={emailToken}
                        onChange={(e) => setEmailToken(e.target.value)}
                        placeholder="Paste email token"
                      />
                      <button
                        className="btn btn-ghost"
                        type="button"
                        disabled={pending || emailToken.length < 4}
                        onClick={() => {
                          void (async () => {
                            const userId = loadUserId();
                            if (!userId || !countryChange) return;
                            setPending(true);
                            try {
                              const res = await api.confirmCountryEmail(
                                userId,
                                countryChange.id,
                                emailToken,
                              );
                              setCountryChange(res.request as CountryChange);
                            } catch (err) {
                              setError(err instanceof Error ? err.message : "Email confirm failed");
                            } finally {
                              setPending(false);
                            }
                          })();
                        }}
                      >
                        Verify email
                      </button>
                    </div>
                  </label>
                ) : null}
                {!countryChange.checks.phone ? (
                  <label className="f">
                    Phone OTP
                    {phoneOtpPreview && process.env.NODE_ENV !== "production" ? (
                      <span className="hint">Code {phoneOtpPreview}</span>
                    ) : null}
                    <div className="row" style={{ gap: 8 }}>
                      <input
                        inputMode="numeric"
                        value={phoneOtp}
                        onChange={(e) => setPhoneOtp(e.target.value.replace(/\D/g, "").slice(0, 6))}
                        placeholder="6-digit OTP"
                      />
                      <button
                        className="btn btn-ghost"
                        type="button"
                        disabled={pending || phoneOtp.length < 4}
                        onClick={() => {
                          void (async () => {
                            const userId = loadUserId();
                            if (!userId || !countryChange) return;
                            setPending(true);
                            try {
                              const res = await api.confirmCountryPhone(
                                userId,
                                countryChange.id,
                                phoneOtp,
                              );
                              setCountryChange(res.request as CountryChange);
                            } catch (err) {
                              setError(err instanceof Error ? err.message : "Phone confirm failed");
                            } finally {
                              setPending(false);
                            }
                          })();
                        }}
                      >
                        Verify phone
                      </button>
                    </div>
                  </label>
                ) : null}
                {!countryChange.checks.face ? (
                  <label className="f">
                    Facial verification
                    <div className="row" style={{ gap: 8 }}>
                      <input
                        value={faceKey}
                        onChange={(e) => setFaceKey(e.target.value)}
                        placeholder="Selfie storage key / capture id"
                      />
                      <button
                        className="btn btn-ghost"
                        type="button"
                        disabled={pending || faceKey.length < 4}
                        onClick={() => {
                          void (async () => {
                            const userId = loadUserId();
                            if (!userId || !countryChange) return;
                            setPending(true);
                            try {
                              const key =
                                faceKey.trim() ||
                                `face-country-${countryChange.id}-${Date.now()}`;
                              const res = await api.confirmCountryFace(
                                userId,
                                countryChange.id,
                                key,
                              );
                              setCountryChange(res.request as CountryChange);
                              setFaceKey(key);
                            } catch (err) {
                              setError(err instanceof Error ? err.message : "Face confirm failed");
                            } finally {
                              setPending(false);
                            }
                          })();
                        }}
                      >
                        Verify face
                      </button>
                    </div>
                    <span className="hint">Capture a liveness selfie, then submit the storage key.</span>
                  </label>
                ) : null}
                {!countryChange.checks.device ? (
                  <button
                    className="btn btn-ghost"
                    type="button"
                    disabled={pending}
                    onClick={() => {
                      void (async () => {
                        const userId = loadUserId();
                        if (!userId || !countryChange) return;
                        setPending(true);
                        try {
                          const res = await api.confirmCountryDevice(
                            userId,
                            countryChange.id,
                            deviceFingerprint(),
                            "web",
                          );
                          setCountryChange(res.request as CountryChange);
                        } catch (err) {
                          setError(err instanceof Error ? err.message : "Device re-reg failed");
                        } finally {
                          setPending(false);
                        }
                      })();
                    }}
                  >
                    Re-register this device
                  </button>
                ) : null}
                {countryChange.status === "READY" ? (
                  <button
                    className="btn btn-primary"
                    type="button"
                    disabled={pending}
                    onClick={() => {
                      void (async () => {
                        const userId = loadUserId();
                        if (!userId || !countryChange) return;
                        setPending(true);
                        try {
                          const res = await api.applyCountryChange(userId, countryChange.id);
                          setAccountCountry(res.countryCode);
                          if (res.countryCode === "NG" || res.countryCode === "GH") {
                            setCountry(res.countryCode);
                            saveCountry(res.countryCode);
                          }
                          setCountryChange(null);
                          setCountryNote(res.message);
                        } catch (err) {
                          setError(err instanceof Error ? err.message : "Apply failed");
                        } finally {
                          setPending(false);
                        }
                      })();
                    }}
                  >
                    Apply country change
                  </button>
                ) : null}
              </>
            )}
            {countryNote ? <StatusMessage kind="ok">{countryNote}</StatusMessage> : null}
          </div>
        </>
      ) : null}

      <div className="card soft stackv" style={{ gap: 12 }}>
        <h3 style={{ fontSize: 16 }}>Transaction PIN</h3>
        {pinSet ? (
          <SuccessMark label="6-digit PIN set" />
        ) : (
          <>
            <p className="muted" style={{ margin: 0 }}>
              {t("auth.pin.lead")}
            </p>
            <label className="f">
              Create 6-digit PIN
              <input
                id="pin"
                inputMode="numeric"
                maxLength={6}
                value={pin}
                onChange={(e) => setPin(e.target.value.replace(/\D/g, "").slice(0, 6))}
              />
            </label>
            <button
              className="btn btn-primary"
              type="button"
              disabled={pending || pin.length !== 6}
              onClick={() => void savePin()}
            >
              {t("auth.pin.submit")}
            </button>
          </>
        )}
      </div>

      {enabled ? (
        <div className="card soft stackv" style={{ gap: 12 }}>
          <SuccessMark label="Authenticator enabled" />
          <p className="muted" style={{ textAlign: "center", margin: 0 }}>
            Withdrawals and new devices will require a step-up code.
          </p>
          {onboard ? (
            <button className="btn btn-primary btn-block" type="button" onClick={continueOnboard}>
              Continue
            </button>
          ) : null}
        </div>
      ) : (
        <div className="card soft stackv" style={{ gap: 12 }}>
          <p className="muted" style={{ margin: 0 }}>
            Use an authenticator app for withdrawals and new devices.
          </p>
          {!secret ? (
            <button className="btn btn-primary" type="button" disabled={pending} onClick={() => void enroll()}>
              {pending ? "Generating…" : "Enroll authenticator"}
            </button>
          ) : (
            <>
              <label className="f">
                Setup key
                <input id="secret" readOnly value={secret} />
              </label>
              <p className="small muted" style={{ margin: 0, wordBreak: "break-all" }}>
                Scan this setup link in your authenticator app if you cannot enter the key.
              </p>
              <p className="small muted" style={{ margin: 0, wordBreak: "break-all" }}>
                {otpauth}
              </p>
              <label className="f">
                Enter 6-digit code
                <input
                  id="code"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  value={code}
                  onChange={(e) => setCode(e.target.value)}
                />
              </label>
              <button
                className="btn btn-primary"
                type="button"
                disabled={pending || code.length < 6}
                onClick={() => void confirm()}
              >
                {pending ? "Confirming…" : "Confirm and enable"}
              </button>
            </>
          )}
          {onboard ? (
            <button
              className="btn btn-ghost btn-block"
              type="button"
              onClick={() => {
                if (pinSet) continueOnboard();
                else router.push("/home");
              }}
            >
              {pinSet ? "Continue without MFA" : "Skip for now"}
            </button>
          ) : null}
        </div>
      )}
      {error ? <StatusMessage kind="error">{error}</StatusMessage> : null}
    </div>
  );

  if (onboard) {
    return <AuthShell>{body}</AuthShell>;
  }

  return <AppShell country={country}>{body}</AppShell>;
}

export default function SecurityPage() {
  return (
    <Suspense fallback={<LoadingBlock label="Loading security…" />}>
      <SecurityInner />
    </Suspense>
  );
}
