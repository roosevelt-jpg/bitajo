import { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { router } from "expo-router";
import { t } from "@/lib/content";
import { Icon } from "@/lib/Icon";
import { Button, Field } from "@/lib/ui";
import { colors, fonts, radius, spacing } from "@/lib/theme";

export default function ScanScreen() {
  const [manual, setManual] = useState(false);
  const [payload, setPayload] = useState("");

  function continueWith(value: string) {
    const trimmed = value.trim();
    if (!trimmed) return;
    if (trimmed.includes("/pair?") || trimmed.includes("sawamoney.com/pair")) {
      try {
        const url = new URL(trimmed);
        router.replace({
          pathname: "/pair",
          params: {
            id: url.searchParams.get("id") ?? "",
            s: url.searchParams.get("s") ?? "",
            p: url.searchParams.get("p") ?? "login",
          },
        });
      } catch {
        setPayload(trimmed);
      }
      return;
    }
    if (trimmed.startsWith("@") || trimmed.includes("sawamoney.com/")) {
      router.replace({
        pathname: "/send-tag",
        params: { tag: trimmed.replace(/^@/, "").replace(/.*\//, "") },
      });
      return;
    }
    router.replace({
      pathname: "/send-crypto",
      params: { address: trimmed },
    });
  }

  return (
    <View style={styles.root}>
      <View style={styles.top}>
        <Pressable
          onPress={() => router.back()}
          style={styles.close}
          accessibilityLabel="Close"
          hitSlop={8}
        >
          <Icon name="x" color="#fff" />
        </Pressable>
        <Text style={styles.title}>{t("mobile.scan.title")}</Text>
        <View style={{ width: 44 }} />
      </View>
      <View style={styles.stage}>
        <View style={styles.frame} />
        <Text style={styles.hint}>{t("mobile.scan.hint")}</Text>
      </View>
      <View style={styles.foot}>
        {manual ? (
          <>
            <Field
              value={payload}
              onChangeText={setPayload}
              autoCapitalize="none"
              placeholder={t("mobile.scan.paste")}
              style={{ backgroundColor: "#fff" }}
            />
            <Button
              label={t("mobile.scan.continue")}
              variant="lime"
              block
              onPress={() => continueWith(payload)}
            />
          </>
        ) : (
          <>
            <Button
              label={t("mobile.scan.manual")}
              variant="lime"
              block
              onPress={() => setManual(true)}
            />
            <Pressable onPress={() => router.replace("/receive/USDT")}>
              <Text style={styles.showCode}>{t("mobile.scan.showCode")}</Text>
            </Pressable>
          </>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: "#0b0d17" },
  top: {
    paddingTop: 54,
    paddingHorizontal: spacing.md,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  close: {
    width: 44,
    height: 44,
    alignItems: "center",
    justifyContent: "center",
  },
  title: {
    color: "#fff",
    fontWeight: "700",
    fontFamily: fonts.displaySemi,
    fontSize: 18,
  },
  stage: { flex: 1, alignItems: "center", justifyContent: "center" },
  frame: {
    width: 260,
    height: 260,
    borderRadius: radius.lg,
    borderWidth: 2,
    borderColor: "rgba(255,255,255,0.85)",
  },
  hint: {
    position: "absolute",
    bottom: 48,
    color: "rgba(255,255,255,0.85)",
    fontFamily: fonts.text,
  },
  foot: { padding: spacing.lg, paddingBottom: 40, gap: 10 },
  showCode: {
    color: "#fff",
    textAlign: "center",
    fontFamily: fonts.textSemi,
    fontWeight: "600",
    paddingVertical: 12,
  },
});
