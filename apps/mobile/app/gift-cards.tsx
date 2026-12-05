import { useCallback, useEffect, useState } from "react";
import { Pressable, Text } from "react-native";
import { mobileApi } from "@/lib/api";
import { getUserId } from "@/lib/session";
import {
  ErrorText,
  Field,
  Muted,
  OkText,
  PrimaryButton,
  Screen,
  Title,
} from "@/lib/ui";
import { colors } from "@/lib/theme";

export default function GiftCardsScreen() {
  const [products, setProducts] = useState<
    Array<{ productId: string; label: string }>
  >([]);
  const [productId, setProductId] = useState("");
  const [unitPrice, setUnitPrice] = useState("10");
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const refresh = useCallback(async () => {
    const userId = getUserId();
    if (!userId) return;
    try {
      const res = await mobileApi.giftCardCatalog(userId);
      const list = (res.products ?? res.items ?? []).map((p) => ({
        productId: p.productId,
        label: p.brand || p.productName || p.productId,
      }));
      setProducts(list);
      if (!productId && list[0]) setProductId(list[0].productId);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Catalog failed");
    }
  }, [productId]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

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
      setMessage(`${res.order.id} · ${res.order.status}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Buy failed");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Screen>
      <Title>Gift cards</Title>
      <Muted>Buy with USD wallet (Reloadly when live).</Muted>
      {products.slice(0, 10).map((p) => (
        <Pressable key={p.productId} onPress={() => setProductId(p.productId)}>
          <Text style={{ color: productId === p.productId ? colors.mint : colors.text, paddingVertical: 6 }}>
            {p.label}
          </Text>
        </Pressable>
      ))}
      <Field keyboardType="decimal-pad" value={unitPrice} onChangeText={setUnitPrice} placeholder="USD amount" />
      <PrimaryButton label="Buy gift card" busy={busy} onPress={() => void buy()} />
      <OkText>{message}</OkText>
      <ErrorText>{error}</ErrorText>
    </Screen>
  );
}
