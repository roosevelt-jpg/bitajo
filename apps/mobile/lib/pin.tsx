import { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { t } from "./content";
import { Icon } from "./Icon";
import { colors, fonts, radius, spacing } from "./theme";

export function PinDots({ length = 6, filled }: { length?: number; filled: number }) {
  return (
    <View style={styles.dots}>
      {Array.from({ length }, (_, i) => (
        <View key={i} style={[styles.dot, i < filled && styles.dotFilled]} />
      ))}
    </View>
  );
}

export function Keypad({
  onDigit,
  onDelete,
}: {
  onDigit: (d: string) => void;
  onDelete: () => void;
}) {
  const keys = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "", "0", "del"] as const;
  return (
    <View style={styles.keypad}>
      {keys.map((k, i) => {
        if (k === "") return <View key={`sp-${i}`} style={styles.key} />;
        if (k === "del") {
          return (
            <Pressable
              key="del"
              style={styles.key}
              onPress={onDelete}
              accessibilityLabel="Delete"
            >
              <Icon name="x" color={colors.ink} size={22} />
            </Pressable>
          );
        }
        return (
          <Pressable key={k} style={styles.key} onPress={() => onDigit(k)}>
            <Text style={styles.keyText}>{k}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

/** Controlled 6-digit PIN entry with keypad. Calls onComplete when filled. */
export function PinPad({
  onComplete,
  length = 6,
}: {
  onComplete: (pin: string) => void;
  length?: number;
}) {
  const [value, setValue] = useState("");

  function push(d: string) {
    if (value.length >= length) return;
    const next = value + d;
    setValue(next);
    if (next.length === length) onComplete(next);
  }

  function del() {
    setValue((v) => v.slice(0, -1));
  }

  return (
    <View style={styles.pad}>
      <PinDots length={length} filled={value.length} />
      <Keypad onDigit={push} onDelete={del} />
    </View>
  );
}

/** Modal-style confirm sheet for money actions. */
export function PinConfirmSheet({
  title,
  subtitle,
  visible,
  onCancel,
  onConfirm,
  faceId,
}: {
  title: string;
  subtitle?: string;
  visible: boolean;
  onCancel: () => void;
  onConfirm: (pin: string) => void;
  faceId?: () => void;
}) {
  if (!visible) return null;
  return (
    <View style={styles.sheetBackdrop}>
      <Pressable style={StyleSheet.absoluteFill} onPress={onCancel} />
      <View style={styles.sheet}>
        <View style={styles.grab} />
        <Text style={styles.sheetTitle}>{title}</Text>
        {subtitle ? <Text style={styles.sheetSub}>{subtitle}</Text> : null}
        <PinPad onComplete={onConfirm} />
        {faceId ? (
          <Pressable style={styles.face} onPress={faceId}>
            <Icon name="user" color={colors.brand} />
            <Text style={styles.faceText}>{t("mobile.pinUnlock.face")}</Text>
          </Pressable>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  dots: { flexDirection: "row", gap: 16, justifyContent: "center", marginVertical: spacing.lg },
  dot: {
    width: 16,
    height: 16,
    borderRadius: 8,
    borderWidth: 2,
    borderColor: colors.brand,
  },
  dotFilled: { backgroundColor: colors.brand },
  keypad: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "center",
  },
  key: {
    width: "33.33%",
    height: 58,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 16,
  },
  keyText: {
    fontSize: 26,
    fontWeight: "600",
    color: colors.ink,
    fontFamily: fonts.displaySemi,
  },
  pad: { gap: spacing.md, alignItems: "stretch" },
  sheetBackdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(6,8,16,0.5)",
    justifyContent: "flex-end",
    zIndex: 20,
  },
  sheet: {
    backgroundColor: colors.bg,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    paddingHorizontal: spacing.lg,
    paddingTop: 14,
    paddingBottom: 34,
    gap: 10,
  },
  grab: {
    width: 40,
    height: 5,
    borderRadius: 9,
    backgroundColor: colors.surface2,
    alignSelf: "center",
  },
  sheetTitle: {
    fontSize: 17,
    fontWeight: "700",
    color: colors.ink,
    fontFamily: fonts.displaySemi,
    textAlign: "center",
  },
  sheetSub: {
    color: colors.muted,
    textAlign: "center",
    fontFamily: fonts.text,
  },
  face: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    minHeight: 44,
    borderRadius: radius.pill,
  },
  faceText: { color: colors.brand, fontWeight: "600", fontFamily: fonts.textSemi },
});
