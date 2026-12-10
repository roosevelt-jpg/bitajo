import { Image, StyleSheet, Text, View, type ImageStyle, type StyleProp, type ViewStyle } from "react-native";
import { getMedia } from "@/lib/content";
import { colors, fonts, radius } from "@/lib/theme";

/** CMS image by key — remote url when published, otherwise a branded placeholder. */
export function CmsImage({
  k,
  style,
  height = 180,
}: {
  k: string;
  style?: StyleProp<ViewStyle>;
  height?: number;
}) {
  const asset = getMedia(k);
  if (asset.url) {
    return (
      <Image
        source={{ uri: asset.url }}
        accessibilityLabel={asset.alt ?? k}
        style={[styles.img, { height }, style as StyleProp<ImageStyle>]}
        resizeMode="cover"
      />
    );
  }

  return (
    <View style={[styles.ph, { height }, style]} accessibilityLabel={asset.alt ?? k}>
      <View style={styles.blob} />
      <Text style={styles.phText}>{asset.alt ?? k}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  img: {
    width: "100%",
    borderRadius: radius.lg,
    backgroundColor: colors.surface,
  },
  ph: {
    width: "100%",
    borderRadius: radius.lg,
    backgroundColor: colors.brandSoft,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
    padding: 16,
  },
  blob: {
    position: "absolute",
    width: 160,
    height: 160,
    borderRadius: 80,
    backgroundColor: colors.brand,
    opacity: 0.12,
    top: -24,
    right: -24,
  },
  phText: {
    color: colors.brandDeep,
    fontFamily: fonts.textSemi,
    fontWeight: "600",
    textAlign: "center",
    fontSize: 14,
  },
});
