import { useState } from "react";
import { Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { Image } from "expo-image";
import { router } from "expo-router";
import { CameraCapture } from "@/lib/CameraCapture";
import { kvSet } from "@/lib/kv";
import { t } from "@/lib/content";
import { Icon } from "@/lib/Icon";
import { colors, fonts, radius, spacing } from "@/lib/theme";

type Phase = "capture" | "preview";

export default function KycIdScreen() {
  const [phase, setPhase] = useState<Phase>("capture");
  const [uri, setUri] = useState<string | null>(null);
  const [idNumber, setIdNumber] = useState("");

  return (
    <View style={styles.root}>
      <View style={styles.top}>
        <Pressable
          onPress={() => router.back()}
          style={styles.close}
          accessibilityLabel={t("mobile.common.close")}
          hitSlop={8}
        >
          <Icon name="x" color="#fff" />
        </Pressable>
        <Text style={styles.title}>{t("mobile.kyc.id.title")}</Text>
        <View style={{ width: 44 }} />
      </View>
      <View style={styles.stage}>
        {phase === "preview" && uri ? (
          <View style={styles.preview}>
            <Image source={{ uri }} style={styles.previewImg} contentFit="cover" />
            <Text style={styles.previewOk}>{t("mobile.kyc.id.sharp")}</Text>
          </View>
        ) : (
          <>
            <Text style={styles.hint}>{t("mobile.kyc.id.fit")}</Text>
            <View style={styles.sample}>
              <Text style={styles.sampleTitle}>A good photo looks like this</Text>
              <Text style={styles.sampleBody}>Flat, in focus, all corners showing, no glare. Example only.</Text>
            </View>
            <TextInput
              value={idNumber}
              onChangeText={setIdNumber}
              placeholder="ID number"
              placeholderTextColor="rgba(255,255,255,0.55)"
              style={styles.idInput}
            />
            <CameraCapture
              key={uri ?? "id-cam"}
              facing="back"
              allowGallery
              style={styles.cam}
              onCaptured={(next) => {
                setUri(next);
                setPhase("preview");
              }}
            />
          </>
        )}
      </View>
      {phase === "preview" ? (
        <View style={styles.foot}>
          <Pressable
            style={styles.shutter}
            onPress={() => {
              if (!uri || !idNumber.trim()) return;
              void kvSet("kyc.idUri", uri);
              void kvSet("kyc.idNumber", idNumber.trim());
              router.push("/kyc-selfie");
            }}
            accessibilityLabel={t("mobile.kyc.id.usePhoto")}
          >
            <Icon name="check" color={colors.limeInk} size={28} />
          </Pressable>
          <Pressable
            onPress={() => {
              setUri(null);
              setPhase("capture");
            }}
          >
            <Text style={styles.alt}>{t("mobile.kyc.id.retake")}</Text>
          </Pressable>
        </View>
      ) : null}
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
  stage: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: spacing.lg,
    gap: spacing.sm,
  },
  hint: {
    color: "rgba(255,255,255,0.85)",
    fontFamily: fonts.text,
    textAlign: "center",
  },
  idInput: {
    width: "100%",
    maxWidth: 360,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.35)",
    color: "#fff",
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontFamily: fonts.text,
  },
  sample: {
    width: "100%",
    maxWidth: 360,
    borderRadius: radius.lg,
    backgroundColor: "rgba(255,255,255,0.1)",
    padding: spacing.md,
    gap: 4,
  },
  sampleTitle: { color: "#fff", fontFamily: fonts.textSemi, fontWeight: "700" },
  sampleBody: { color: "rgba(255,255,255,0.78)", fontFamily: fonts.text, fontSize: 13 },
  cam: { maxWidth: 360 },
  preview: { alignItems: "center", gap: 12, width: "100%" },
  previewImg: {
    width: "100%",
    height: 200,
    borderRadius: radius.lg,
    backgroundColor: colors.surface,
  },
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
});
