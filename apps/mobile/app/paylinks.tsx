import { StyleSheet, Text, View } from "react-native";
import { router } from "expo-router";
import { Icon } from "@/lib/Icon";
import { t, useAppConfig } from "@/lib/content";
import { Header, IconButton, ListItem, Screen } from "@/lib/ui";
import { colors, fonts, radius, spacing } from "@/lib/theme";

const LINKS = [
  {
    id: "1",
    title: "Logo design deposit",
    subtitle: "$150 · Paid",
    status: "paid" as const,
  },
  {
    id: "2",
    title: "Ankara tote bags",
    subtitle: "₦18,500 · 12 paid",
    status: "active" as const,
  },
  {
    id: "3",
    title: "Tip jar",
    subtitle: "Any amount · 4 paid",
    status: "active" as const,
  },
];

export default function PaylinksScreen() {
  const flags = useAppConfig().featureFlags;
  if (!flags.paylinks) {
    return (
      <Screen>
        <Header title={t("mobile.paylinks.title")} onBack={() => router.back()} />
        <Text style={styles.disabled}>{t("mobile.paylinks.disabled")}</Text>
      </Screen>
    );
  }

  return (
    <Screen>
      <Header
        title={t("mobile.paylinks.title")}
        onBack={() => router.back()}
        right={
          <IconButton
            name="plus"
            onPress={() => router.push("/paylink-new")}
            accessibilityLabel={t("mobile.paylinks.newA11y")}
          />
        }
      />
      {LINKS.map((l) => {
        const statusLabel =
          l.status === "paid"
            ? t("mobile.paylinks.status.paid")
            : t("mobile.paylinks.status.active");
        return (
          <ListItem
            key={l.id}
            icon={
              <View style={styles.ic}>
                <Icon name="link" color={colors.ink} />
              </View>
            }
            title={l.title}
            subtitle={l.subtitle}
            right={
              <View
                style={[
                  styles.pill,
                  l.status === "paid" ? styles.pillUp : styles.pillBrand,
                ]}
              >
                <Text
                  style={[
                    styles.pillText,
                    l.status === "paid"
                      ? { color: colors.up }
                      : { color: colors.brand },
                  ]}
                >
                  {statusLabel}
                </Text>
              </View>
            }
            onPress={() => router.push("/paylink-new")}
          />
        );
      })}
    </Screen>
  );
}

const styles = StyleSheet.create({
  ic: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.surface,
    alignItems: "center",
    justifyContent: "center",
  },
  pill: {
    borderRadius: radius.pill,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  pillUp: { backgroundColor: colors.upSoft },
  pillBrand: { backgroundColor: colors.brandSoft },
  pillText: { fontSize: 12, fontWeight: "700", fontFamily: fonts.textBold },
  disabled: {
    color: colors.muted,
    fontFamily: fonts.text,
    marginTop: spacing.md,
  },
});
