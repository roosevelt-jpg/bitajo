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
import { fonts, radius, spacing } from "@/lib/theme";

const BRANDS: Array<{ key: string; color: string }> = [
  { key: "mobile.giftcards.brand.amazon", color: "#232f3e" },
  { key: "mobile.giftcards.brand.apple", color: "#1d1d1f" },
  { key: "mobile.giftcards.brand.steam", color: "#1b2838" },
  { key: "mobile.giftcards.brand.google", color: "#34a853" },
  { key: "mobile.giftcards.brand.xbox", color: "#107c10" },
  { key: "mobile.giftcards.brand.netflix", color: "#e50914" },
  { key: "mobile.giftcards.brand.itunes", color: "#fc3c44" },
  { key: "mobile.giftcards.brand.sephora", color: "#000000" },
];

export default function GiftCardsScreen() {
  const [q, setQ] = useState("");
  const banner = useBanner("mobile.giftcards");
  const list = BRANDS.map((b) => ({ ...b, name: t(b.key) })).filter((b) =>
    b.name.toLowerCase().includes(q.trim().toLowerCase()),
  );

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
            key={b.key}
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
            <Text style={styles.den}>$100</Text>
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
    aspectRatio: 1.586,
    borderRadius: 14,
    padding: spacing.md,
    justifyContent: "space-between",
    overflow: "hidden",
  },
  den: {
    position: "absolute",
    right: 10,
    bottom: 10,
    backgroundColor: "rgba(255,255,255,0.92)",
    color: "#0b0d17",
    fontWeight: "800",
    fontFamily: fonts.displayExtra,
    fontSize: 12,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 99,
    overflow: "hidden",
  },
  name: { color: "#fff", fontWeight: "800", fontFamily: fonts.displaySemi, fontSize: 16 },
  sub: { color: "rgba(255,255,255,0.75)", fontFamily: fonts.text, fontSize: 12 },
});
