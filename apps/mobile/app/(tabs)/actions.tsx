import { Pressable, StyleSheet, Text, View } from "react-native";
import { router } from "expo-router";
import { t, useQuickActions } from "@/lib/content";
import { type IconName } from "@/lib/Icon";
import { Tile } from "@/lib/ui";
import { colors, fonts, radius, spacing } from "@/lib/theme";

export default function ActionsSheetScreen() {
  const actions = useQuickActions("actionsSheet");

  function close() {
    if (router.canGoBack()) router.back();
    else router.replace("/(tabs)");
  }

  return (
    <View style={styles.backdrop}>
      <Pressable style={StyleSheet.absoluteFill} onPress={close} />
      <View style={styles.sheet}>
        <View style={styles.grab} />
        <Text style={styles.title}>{t("mobile.actions.title")}</Text>
        <View style={styles.grid}>
          {actions.map((a) => (
            <Tile
              key={a.id}
              icon={(a.iconKey as IconName) || "more"}
              label={a.label}
              onPress={() => {
                close();
                router.push(a.route as never);
              }}
            />
          ))}
        </View>
        <Pressable style={styles.close} onPress={close}>
          <Text style={styles.closeText}>{t("mobile.actions.close")}</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: "rgba(6,8,16,0.5)",
    justifyContent: "flex-end",
  },
  sheet: {
    backgroundColor: colors.bg,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    paddingHorizontal: spacing.lg,
    paddingTop: 14,
    paddingBottom: 34,
    gap: 14,
  },
  grab: {
    width: 40,
    height: 5,
    borderRadius: 9,
    backgroundColor: colors.surface2,
    alignSelf: "center",
  },
  title: {
    fontSize: 17,
    fontWeight: "700",
    color: colors.ink,
    fontFamily: fonts.displaySemi,
  },
  grid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 16,
    justifyContent: "space-between",
  },
  close: {
    minHeight: 48,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.line,
    alignItems: "center",
    justifyContent: "center",
  },
  closeText: { color: colors.ink, fontWeight: "600", fontFamily: fonts.textSemi },
});
