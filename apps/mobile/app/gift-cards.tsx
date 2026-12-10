import { useCallback, useEffect, useState } from "react";
import { Pressable, Text, View } from "react-native";
import { router } from "expo-router";
import { mobileApi } from "@/lib/api";
import { getUserId } from "@/lib/session";
import { loadCountry } from "@/lib/country";
import {
  ErrorText,
  Field,
  GhostButton,
  Muted,
  OkText,
  Panel,
  PrimaryButton,
  Screen,
  Title,
} from "@/lib/ui";
import { colors } from "@/lib/theme";

const SELL_BRANDS = ["Amazon", "Apple", "Steam", "Google Play", "Xbox", "Netflix"] as const;

type Mode = "buy" | "sell" | "orders";

export default function GiftCardsScreen() {
  const [mode, setMode] = useState<Mode>("buy");
  const [products, setProducts] = useState<
    Array<{ productId: string; label: string }>
  >([]);
  const [productId, setProductId] = useState("");
  const [unitPrice, setUnitPrice] = useState("10");
  const [sellBrand, setSellBrand] = useState("Amazon");
  const [sellFace, setSellFace] = useState("50");
  const [sellCode, setSellCode] = useState("");
  const [orders, setOrders] = useState<
    Array<{
      id: string;
      brand: string;
      status: string;
      settlementAsset: string;
      settlementMinor: string;
      createdAt: string;
    }>
  >([]);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const refreshCatalog = useCallback(async () => {
    const userId = getUserId();
    if (!userId) return;
    try {
      const country = await loadCountry();
      const res = await mobileApi.giftCardCatalog(userId, country);
      const list = (res.items ?? []).map((p) => ({
        productId: p.productId,
        label: p.brand || p.productName || p.productId,
      }));
      setProducts(list);
      if (!productId && list[0]) setProductId(list[0].productId);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Catalog failed");
    }
  }, [productId]);

  const refreshOrders = useCallback(async () => {
    const userId = getUserId();
    if (!userId) return;
    const res = await mobileApi.giftCardOrders(userId);
    setOrders(res.items);
  }, []);

  useEffect(() => {
    void refreshCatalog();
  }, [refreshCatalog]);

  useEffect(() => {
    if (mode === "orders") {
      void refreshOrders().catch((err) =>
        setError(err instanceof Error ? err.message : "Orders failed"),
      );
    }
  }, [mode, refreshOrders]);

  async function buy() {
    const userId = getUserId();
    if (!userId) return;
    setBusy(true);
    setError(null);
    try {
      const res = await mobileApi.giftCardBuy({
        userId,
        productId: productId || undefined,
        brand: products.find((p) => p.productId === productId)?.label,
        unitPrice,
        faceValueMinor: String(Math.round(Number(unitPrice) * 100)),
        idempotencyKey: `m-gc-${Date.now()}`,
      });
      const status = res.order?.status ?? res.status ?? "ok";
      const id = res.order?.id ?? "";
      setMessage(`${id} · ${status}${res.message ? ` · ${res.message}` : ""}`);
      await refreshOrders();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Buy failed");
    } finally {
      setBusy(false);
    }
  }

  async function sell() {
    const userId = getUserId();
    if (!userId) return;
    setBusy(true);
    setError(null);
    try {
      const res = await mobileApi.giftCardSell({
        userId,
        brand: sellBrand.trim(),
        faceValueMinor: String(Math.round(Number(sellFace) * 100)),
        codeOrImageRef: sellCode.trim(),
        idempotencyKey: `m-gcs-${Date.now()}`,
      });
      setMessage(
        `Sell ${res.order.id} · ${res.order.status} · ${res.order.settlementMinor} ${res.order.settlementAsset}${
          res.order.fraudDecision ? ` · ${res.order.fraudDecision}` : ""
        }`,
      );
      setMode("orders");
      await refreshOrders();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Sell failed");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Screen>
      <Title>Gift cards</Title>
      <Muted>Buy (Reloadly when live), sell, and track orders.</Muted>
      <View style={{ flexDirection: "row", gap: 8, flexWrap: "wrap" }}>
        {(["buy", "sell", "orders"] as Mode[]).map((m) => (
          <Pressable
            key={m}
            onPress={() => setMode(m)}
            style={{
              paddingHorizontal: 14,
              paddingVertical: 8,
              borderRadius: 999,
              backgroundColor: mode === m ? colors.brandSoft : colors.surface,
            }}
          >
            <Text
              style={{
                color: mode === m ? colors.brand : colors.muted,
                fontWeight: "700",
                textTransform: "capitalize",
              }}
            >
              {m}
            </Text>
          </Pressable>
        ))}
      </View>

      {mode === "buy" ? (
        <>
          {products.slice(0, 12).map((p) => (
            <Pressable key={p.productId} onPress={() => setProductId(p.productId)}>
              <Text
                style={{
                  color: productId === p.productId ? colors.brand : colors.ink,
                  paddingVertical: 6,
                }}
              >
                {p.label}
              </Text>
            </Pressable>
          ))}
          <Field
            keyboardType="decimal-pad"
            value={unitPrice}
            onChangeText={setUnitPrice}
            placeholder="USD amount"
          />
          <PrimaryButton label="Buy gift card" busy={busy} onPress={() => void buy()} />
          <GhostButton label="Refresh catalog" onPress={() => void refreshCatalog()} />
        </>
      ) : null}

      {mode === "sell" ? (
        <>
          <Muted>Pick a brand</Muted>
          {SELL_BRANDS.map((b) => (
            <Pressable
              key={b}
              onPress={() =>
                router.push({
                  pathname: "/giftcards/[brand]",
                  params: { brand: encodeURIComponent(b) },
                })
              }
            >
              <Text
                style={{
                  color: colors.ink,
                  paddingVertical: 10,
                  fontWeight: "600",
                }}
              >
                {b}
              </Text>
            </Pressable>
          ))}
          <Field value={sellBrand} onChangeText={setSellBrand} placeholder="Or type a brand" />
          <Field
            keyboardType="decimal-pad"
            value={sellFace}
            onChangeText={setSellFace}
            placeholder="Face value USD"
          />
          <Field
            value={sellCode}
            onChangeText={setSellCode}
            placeholder="Code or image ref"
            autoCapitalize="none"
          />
          <PrimaryButton
            label="Submit sell order"
            busy={busy}
            disabled={sellCode.trim().length < 4}
            onPress={() => void sell()}
          />
          <GhostButton
            label={`Open ${sellBrand || "brand"} sell flow`}
            onPress={() =>
              router.push({
                pathname: "/giftcards/[brand]",
                params: { brand: encodeURIComponent(sellBrand.trim() || "Amazon") },
              })
            }
          />
        </>
      ) : null}

      {mode === "orders" ? (
        <>
          {orders.map((o) => (
            <Panel key={o.id}>
              <Text style={{ color: colors.text, fontWeight: "700" }}>
                {o.brand} · {o.status}
              </Text>
              <Muted>{`${o.settlementMinor} ${o.settlementAsset}`}</Muted>
              <Muted>{new Date(o.createdAt).toLocaleString()}</Muted>
            </Panel>
          ))}
          {orders.length === 0 ? <Muted>No orders yet</Muted> : null}
          <GhostButton label="Refresh orders" onPress={() => void refreshOrders()} />
        </>
      ) : null}

      <OkText>{message}</OkText>
      <ErrorText>{error}</ErrorText>
    </Screen>
  );
}
