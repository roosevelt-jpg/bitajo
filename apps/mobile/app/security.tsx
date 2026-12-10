import { useEffect, useState } from "react";
import { mobileApi } from "@/lib/api";
import { getUserId } from "@/lib/session";
import {
  biometricsAvailable,
  enableBiometricUnlock,
} from "@/lib/biometrics";
import { setBiometricUnlockEnabled, isBiometricUnlockEnabled } from "@/lib/secure-session";
import {
  ErrorText,
  Field,
  Muted,
  OkText,
  Panel,
  PrimaryButton,
  Screen,
  Title,
} from "@/lib/ui";

export default function SecurityScreen() {
  const [pin, setPin] = useState("");
  const [pinSet, setPinSet] = useState(false);
  const [totpSecret, setTotpSecret] = useState<string | null>(null);
  const [totpCode, setTotpCode] = useState("");
  const [bioOn, setBioOn] = useState(false);
  const [bioAvail, setBioAvail] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    void (async () => {
      try {
        const status = await mobileApi.pinStatus();
        setPinSet(status.set);
        setBioOn(await isBiometricUnlockEnabled());
        const avail = await biometricsAvailable();
        setBioAvail(avail.hardware && avail.enrolled);
      } catch {
        // ignore
      }
    })();
  }, []);

  async function savePin() {
    const userId = getUserId();
    if (!userId) return;
    setBusy(true);
    setError(null);
    try {
      await mobileApi.setPin(userId, pin);
      setPinSet(true);
      setMessage("Transaction PIN set");
      setPin("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "PIN failed");
    } finally {
      setBusy(false);
    }
  }

  async function enrollTotp() {
    const userId = getUserId();
    if (!userId) return;
    setBusy(true);
    try {
      const res = await mobileApi.enrollTotp(userId);
      setTotpSecret(res.secret);
      setMessage("Scan/enter secret, then confirm");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Enroll failed");
    } finally {
      setBusy(false);
    }
  }

  async function confirmTotp() {
    const userId = getUserId();
    if (!userId) return;
    setBusy(true);
    try {
      await mobileApi.confirmTotp(userId, totpCode);
      setMessage("TOTP enabled");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Confirm failed");
    } finally {
      setBusy(false);
    }
  }

  async function toggleBio() {
    if (bioOn) {
      await setBiometricUnlockEnabled(false);
      setBioOn(false);
      setMessage("Biometric unlock off");
      return;
    }
    const ok = await enableBiometricUnlock();
    setBioOn(ok);
    setMessage(ok ? "Biometric unlock on" : "Biometrics unavailable");
  }

  return (
    <Screen>
      <Title>Security</Title>
      <Muted>PIN for money moves · TOTP for MFA · biometrics for unlock.</Muted>
      <Panel soft>
        <Muted>{pinSet ? "PIN is set" : "PIN not set"}</Muted>
        <Field
          keyboardType="number-pad"
          secureTextEntry
          maxLength={6}
          value={pin}
          onChangeText={setPin}
          placeholder="6-digit PIN"
        />
        <PrimaryButton
          label="Save PIN"
          busy={busy}
          disabled={pin.length !== 6}
          onPress={() => void savePin()}
        />
      </Panel>
      <Panel soft>
        <PrimaryButton label="Enroll TOTP" busy={busy} onPress={() => void enrollTotp()} />
        <OkText>{totpSecret ? `Secret: ${totpSecret}` : null}</OkText>
        <Field
          keyboardType="number-pad"
          value={totpCode}
          onChangeText={setTotpCode}
          placeholder="TOTP code"
        />
        <PrimaryButton label="Confirm TOTP" busy={busy} onPress={() => void confirmTotp()} />
      </Panel>
      <PrimaryButton
        label={bioOn ? "Disable biometric unlock" : "Enable biometric unlock"}
        busy={busy}
        disabled={!bioAvail && !bioOn}
        onPress={() => void toggleBio()}
      />
      <OkText>{message}</OkText>
      <ErrorText>{error}</ErrorText>
    </Screen>
  );
}
