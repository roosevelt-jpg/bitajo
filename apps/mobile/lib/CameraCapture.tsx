import { useEffect, useRef, useState } from "react";
import { StyleSheet, Text, View, type StyleProp, type ViewStyle } from "react-native";
import { CameraView, useCameraPermissions } from "expo-camera";
import * as ImagePicker from "expo-image-picker";
import { Image } from "expo-image";
import { t } from "@/lib/content";
import { colors, fonts, radius, spacing } from "@/lib/theme";
import { Button, ErrorText, PrimaryButton } from "@/lib/ui";

type Props = {
  facing?: "front" | "back";
  onCaptured: (uri: string) => void;
  style?: StyleProp<ViewStyle>;
  allowGallery?: boolean;
};

/** Live camera preview + capture (falls back to gallery when camera unavailable). */
export function CameraCapture({
  facing = "back",
  onCaptured,
  style,
  allowGallery = true,
}: Props) {
  const cam = useRef<{
    takePictureAsync?: (opts?: {
      quality?: number;
      skipProcessing?: boolean;
    }) => Promise<{ uri: string } | undefined>;
  } | null>(null);
  const [permission, requestPermission] = useCameraPermissions();
  const [busy, setBusy] = useState(false);
  const [preview, setPreview] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (permission && !permission.granted && permission.canAskAgain) {
      void requestPermission();
    }
  }, [permission, requestPermission]);

  async function snap() {
    setError(null);
    setBusy(true);
    try {
      const take = cam.current?.takePictureAsync;
      if (!take) throw new Error(t("mobile.kyc.camera.failed"));
      const photo = await take({
        quality: 0.85,
        skipProcessing: true,
      });
      if (!photo?.uri) throw new Error(t("mobile.kyc.camera.failed"));
      setPreview(photo.uri);
      onCaptured(photo.uri);
    } catch (err) {
      setError(err instanceof Error ? err.message : t("mobile.kyc.camera.failed"));
    } finally {
      setBusy(false);
    }
  }

  async function fromGallery() {
    setError(null);
    setBusy(true);
    try {
      const res = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        quality: 0.85,
      });
      if (res.canceled || !res.assets[0]?.uri) return;
      setPreview(res.assets[0].uri);
      onCaptured(res.assets[0].uri);
    } catch (err) {
      setError(err instanceof Error ? err.message : t("mobile.kyc.camera.failed"));
    } finally {
      setBusy(false);
    }
  }

  if (preview) {
    return (
      <View style={[styles.wrap, style]}>
        <Image source={{ uri: preview }} style={styles.preview} contentFit="cover" />
        <View style={styles.actions}>
          <Button
            label={t("mobile.kyc.id.retake")}
            variant="ghost"
            onPress={() => {
              setPreview(null);
            }}
          />
        </View>
      </View>
    );
  }

  if (!permission?.granted) {
    return (
      <View style={[styles.wrap, styles.fallback, style]}>
        <Text style={styles.hint}>{t("mobile.kyc.camera.permission")}</Text>
        <PrimaryButton label={t("mobile.kyc.camera.allow")} onPress={() => void requestPermission()} />
        {allowGallery ? (
          <Button
            label={t("mobile.kyc.id.gallery")}
            variant="ghost"
            busy={busy}
            onPress={() => void fromGallery()}
          />
        ) : null}
        <ErrorText>{error}</ErrorText>
      </View>
    );
  }

  return (
    <View style={[styles.wrap, style]}>
      <CameraView ref={cam} style={styles.camera} facing={facing} />
      <View style={styles.actions}>
        <PrimaryButton
          label={t("mobile.kyc.selfie.capture")}
          busy={busy}
          onPress={() => void snap()}
        />
        {allowGallery ? (
          <Button
            label={t("mobile.kyc.id.gallery")}
            variant="ghost"
            busy={busy}
            onPress={() => void fromGallery()}
          />
        ) : null}
      </View>
      <ErrorText>{error}</ErrorText>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    width: "100%",
    gap: spacing.sm,
    borderRadius: radius.lg,
    overflow: "hidden",
  },
  camera: {
    width: "100%",
    height: 280,
    borderRadius: radius.lg,
    overflow: "hidden",
    backgroundColor: colors.ink,
  },
  preview: {
    width: "100%",
    height: 280,
    borderRadius: radius.lg,
    backgroundColor: colors.surface,
  },
  fallback: {
    minHeight: 220,
    backgroundColor: colors.brandSoft,
    alignItems: "center",
    justifyContent: "center",
    padding: spacing.md,
  },
  hint: {
    color: colors.brandDeep,
    fontFamily: fonts.textSemi,
    textAlign: "center",
    marginBottom: spacing.sm,
  },
  actions: { gap: 8 },
});
