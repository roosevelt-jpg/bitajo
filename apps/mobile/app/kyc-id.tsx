import { useEffect, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { router } from "expo-router";
import { CmsImage } from "@/lib/CmsImage";
import { t } from "@/lib/content";
import { Icon } from "@/lib/Icon";
import { ProgressBar } from "@/lib/ui";
import { colors, fonts, radius, spacing } from "@/lib/theme";

type Phase = "frame" | "capturing" | "preview";

export default function KycIdScreen() {
  const [phase, setPhase] = useState<Phase>("frame");
  const [pct, setPct] = useState(0);

  useEffect(() => {
    if (phase !== "capturing") return;
    setPct(0);
    const id = setInterval(() => {
      setPct((p) => {
        if (p >= 100) {
          clearInterval(id);
          setPhase("preview");
          return 100;
        }
        return p + 8;
      });
    }, 60);
    return () => clearInterval(id);
  }, [phase]);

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
        <Text style={styles.title}>{t("mobile.kyc.id.title")}</Text>
        <View style={{ width: 44 }} />
      </View>
      <View style={styles.stage}>
        {phase === "preview" ? (
          <View style={styles.preview}>
            <CmsImage k="mobile.kyc.id.frame" height={170} style={styles.previewImg} />
            <Text style={styles.previewOk}>{t("mobile.kyc.id.sharp")}</Text>
          </View>
        ) : (
          <>
            <View style={styles.frame} />
            <Text style={styles.hint}>
              {phase === "capturing"
                ? t("mobile.kyc.id.hold")
                : t("mobile.kyc.id.fit")}
            </Text>
          </>
        )}
      </View>
      <View style={styles.foot}>
        {phase === "capturing" ? (
          <View style={styles.progressWrap}>
            <ProgressBar pct={pct} />
            <Text style={styles.alt}>{t("mobile.kyc.id.uploading")}</Text>
          </View>
        ) : null}
        {phase === "preview" ? (
          <>
            <Pressable
              style={styles.shutter}
              onPress={() => router.push("/kyc-selfie")}
              accessibilityLabel="Use photo"
            >
              <Icon name="check" color={colors.limeInk} size={28} />
            </Pressable>
            <Pressable onPress={() => setPhase("frame")}>
              <Text style={styles.alt}>{t("mobile.kyc.id.retake")}</Text>
            </Pressable>
          </>
        ) : phase === "frame" ? (
          <>
            <Pressable
              style={styles.shutter}
              onPress={() => setPhase("capturing")}
              accessibilityLabel="Capture"
            />
            <Pressable onPress={() => setPhase("capturing")}>
              <Text style={styles.alt}>{t("mobile.kyc.id.gallery")}</Text>
            </Pressable>
          </>
        ) : null}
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
    width: 290,
    height: 170,
    borderRadius: 18,
    borderWidth: 2,
    borderColor: "rgba(255,255,255,0.85)",
  },
  hint: {
    position: "absolute",
    bottom: 48,
    color: "rgba(255,255,255,0.85)",
    fontFamily: fonts.text,
  },
  preview: { alignItems: "center", gap: 12, width: "100%", paddingHorizontal: spacing.lg },
  previewImg: { borderRadius: radius.lg, overflow: "hidden" },
  previewOk: { color: colors.lime, fontFamily: fonts.textSemi, fontWeight: "600" },
  foot: {
    padding: spacing.lg,
    paddingBottom: 40,
    alignItems: "center",
    gap: 14,
  },
  shutter: {
    width: 76,
    height: 76,
    borderRadius: 38,
    borderWidth: 5,
    borderColor: "#fff",
    backgroundColor: colors.lime,
    alignItems: "center",
    justifyContent: "center",
  },
  alt: { color: "#fff", fontFamily: fonts.text, fontSize: 13 },
  progressWrap: { width: "100%", gap: 10, marginBottom: 8 },
});
