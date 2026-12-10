import { Pressable, StyleSheet, Text, View } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { t } from "@/lib/content";
import { Icon } from "@/lib/Icon";
import { colors, fonts, radius, spacing } from "@/lib/theme";

export default function SuccessScreen() {
  const params = useLocalSearchParams<{
    title?: string;
    body?: string;
    receipt?: string;
  }>();
  const title = params.title ?? t("mobile.success.defaultTitle");
  const body = params.body ?? t("mobile.success.defaultBody");

  return (
    <SafeAreaView style={styles.root}>
      <View style={styles.body}>
        <View style={styles.stamp}>
          <Icon name="check" size={48} color={colors.brand} />
        </View>
        <Text style={styles.title}>{title}</Text>
        <Text style={styles.lead}>{body}</Text>
      </View>
      <View style={styles.foot}>
        {params.receipt ? (
          <Pressable
            style={styles.lime}
            onPress={() => router.replace(params.receipt as never)}
          >
            <Text style={styles.limeText}>{t("mobile.success.receipt")}</Text>
          </Pressable>
        ) : null}
        <Pressable style={styles.ghost} onPress={() => router.replace("/(tabs)")}>
          <Text style={styles.ghostText}>{t("mobile.success.home")}</Text>
        </Pressable>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.brand },
  body: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: spacing.lg,
    gap: 14,
  },
  stamp: {
    width: 110,
    height: 110,
    borderRadius: 55,
    backgroundColor: colors.lime,
    alignItems: "center",
    justifyContent: "center",
  },
  title: {
    color: colors.onBrand,
    fontSize: 32,
    fontWeight: "800",
    fontFamily: fonts.displayExtra,
  },
  lead: {
    color: "rgba(255,255,255,0.85)",
    textAlign: "center",
    fontSize: 16,
    fontFamily: fonts.text,
    lineHeight: 24,
  },
  foot: { padding: spacing.lg, paddingBottom: 30, gap: 10 },
  lime: {
    minHeight: 54,
    borderRadius: radius.pill,
    backgroundColor: colors.lime,
    alignItems: "center",
    justifyContent: "center",
  },
  limeText: {
    color: colors.limeInk,
    fontWeight: "700",
    fontFamily: fonts.textBold,
  },
  ghost: {
    minHeight: 54,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.35)",
    alignItems: "center",
    justifyContent: "center",
  },
  ghostText: {
    color: colors.onBrand,
    fontWeight: "600",
    fontFamily: fonts.textSemi,
  },
});
