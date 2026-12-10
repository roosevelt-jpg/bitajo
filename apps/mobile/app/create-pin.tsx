import { useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { router } from "expo-router";
import * as SecureStore from "expo-secure-store";
import { t } from "@/lib/content";
import { Header, Muted, Screen, Title } from "@/lib/ui";
import { PinPad } from "@/lib/pin";
import { colors, fonts } from "@/lib/theme";

const PIN_KEY = "bitajo.tx_pin_set";

export default function CreatePinScreen() {
  const [first, setFirst] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [tick, setTick] = useState(0);

  async function onComplete(pin: string) {
    setError(null);
    if (!first) {
      setFirst(pin);
      setTick((n) => n + 1);
      return;
    }
    if (pin !== first) {
      setError("PINs don't match. Try again.");
      setFirst(null);
      setTick((n) => n + 1);
      return;
    }
    await SecureStore.setItemAsync(PIN_KEY, "1");
    router.replace("/biometrics");
  }

  return (
    <Screen>
      <Header title="" onBack={() => router.back()} />
      <Title>{first ? "Confirm your PIN" : t("mobile.pin.createTitle")}</Title>
      <Muted>{t("mobile.pin.createLead")}</Muted>
      <View key={tick} style={styles.pad}>
        <PinPad onComplete={(p) => void onComplete(p)} />
      </View>
      {error ? <Text style={styles.err}>{error}</Text> : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  pad: { marginTop: 24 },
  err: { color: colors.down, textAlign: "center", fontFamily: fonts.text },
});
