import { useEffect, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { router } from "expo-router";
import { isFeatureEnabled, t, useBanner } from "@/lib/content";
import {
  Banner,
  Field,
  Header,
  Muted,
  Screen,
} from "@/lib/ui";
import { colors, fonts, radius, spacing } from "@/lib/theme";

const BRANDS: Array<{ name: string; color: string }> = [
  { name: "Amazon", color: "#232f3e" },
  { name: "Apple", color: "#1d1d1f" },
  { name: "Steam", color: "#1b2838" },
  { name: "Google Play", color: "#34a853" },
  { name: "Xbox", color: "#107c10" },
  { name: "Netflix", color: "#e50914" },
  { name: "iTunes", color: "#fc3c44" },
  { name: "Sephora", color: "#000000" },
];

export default function GiftCardsScreen() {
  const [q, setQ] = useState("");
  const banner = useBanner("mobile.giftcards");
  const list = BRANDS.filter((b) => b.name.toLowerCase().includes(q.trim().toLowerCase()));

  useEffect(() => {
    if (!isFeatureEnabled("giftcards")) router.replace("/(tabs)");
  }, []);

  return (
    <Screen>
      <Header title={t("mobile.giftcards.title")} onBack={() => router.back()} />
      {banner ? (
        <Banner
          title={banner.title}
          body={banner.body}
          tone={banner.tone}
          onPress={() => (banner.route ? router.push(banner.route as never) : undefined)}
        />
      ) : null}
      <Field
        value={q}
        onChangeText={setQ}
        placeholder={t("mobile.giftcards.search")}
        autoCapitalize="none"
      />
      <View style={styles.grid}>
        {list.map((b) => (
          <Pressable
            key={b.name}
            style={[styles.card, { backgroundColor: b.color }]}
            onPress={() =>
              router.push({
                pathname: "/giftcards/[brand]",
                params: { brand: encodeURIComponent(b.name) },
              })
            }
          >
            <Text style={styles.name}>{b.name}</Text>
            <Text style={styles.sub}>{t("mobile.giftcards.from")}</Text>
          </Pressable>
        ))}
      </View>
      {list.length === 0 ? <Muted>{t("mobile.giftcards.empty")}</Muted> : null}
      <Pressable onPress={() => router.push("/giftcards/trade/GC-4471")}>
        <Muted>{t("mobile.giftcards.sample")}</Muted>
      </Pressable>
    </Screen>
  );
}

const styles = StyleSheet.create({
  grid: { flexDirection: "row", flexWrap: "wrap", gap: 12 },
  card: {
    width: "47%",
    minHeight: 110,
    borderRadius: radius.lg,
    padding: spacing.md,
    justifyContent: "flex-end",
  },
  name: {
    color: "#fff",
    fontSize: 18,
    fontWeight: "800",
    fontFamily: fonts.displayExtra,
  },
  sub: { color: "rgba(255,255,255,0.85)", fontSize: 12, fontFamily: fonts.text, marginTop: 4 },
});
