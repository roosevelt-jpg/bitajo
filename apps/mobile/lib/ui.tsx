import type { ReactNode } from "react";
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  type TextInputProps,
  type ScrollViewProps,
} from "react-native";
import { colors, spacing } from "./theme";

export function Screen({ children, style, ...rest }: ScrollViewProps) {
  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.bg }}
      contentContainerStyle={[styles.screen, style]}
      keyboardShouldPersistTaps="handled"
      {...rest}
    >
      {children}
    </ScrollView>
  );
}

export function BrandTitle({ subtitle }: { subtitle?: string }) {
  return (
    <View style={{ gap: 4, marginBottom: spacing.md }}>
      <Text style={styles.brand}>Bitajo</Text>
      {subtitle ? <Text style={styles.muted}>{subtitle}</Text> : null}
    </View>
  );
}

export function Title({ children }: { children: string }) {
  return <Text style={styles.title}>{children}</Text>;
}

export function Muted({ children }: { children: string }) {
  return <Text style={styles.muted}>{children}</Text>;
}

export function Field(props: TextInputProps) {
  return (
    <TextInput
      placeholderTextColor="#7a8a8c"
      {...props}
      style={[styles.input, props.style]}
    />
  );
}

export function PrimaryButton({
  label,
  onPress,
  busy,
  disabled,
}: {
  label: string;
  onPress: () => void;
  busy?: boolean;
  disabled?: boolean;
}) {
  return (
    <Pressable
      style={[styles.btn, (disabled || busy) && { opacity: 0.55 }]}
      onPress={onPress}
      disabled={disabled || busy}
    >
      {busy ? (
        <ActivityIndicator color={colors.ink} />
      ) : (
        <Text style={styles.btnText}>{label}</Text>
      )}
    </Pressable>
  );
}

export function GhostButton({
  label,
  onPress,
  disabled,
}: {
  label: string;
  onPress: () => void;
  disabled?: boolean;
}) {
  return (
    <Pressable
      style={[styles.ghost, disabled && { opacity: 0.5 }]}
      onPress={onPress}
      disabled={disabled}
    >
      <Text style={styles.link}>{label}</Text>
    </Pressable>
  );
}

export function Panel({ children }: { children: ReactNode }) {
  return <View style={styles.panel}>{children}</View>;
}

export function ErrorText({ children }: { children: string | null }) {
  if (!children) return null;
  return <Text style={styles.error}>{children}</Text>;
}

export function OkText({ children }: { children: string | null }) {
  if (!children) return null;
  return <Text style={styles.ok}>{children}</Text>;
}

const styles = StyleSheet.create({
  screen: {
    padding: spacing.lg,
    gap: spacing.sm,
    paddingBottom: 48,
  },
  brand: { color: colors.sand, fontSize: 34, fontWeight: "700" },
  title: { color: colors.sand, fontSize: 24, fontWeight: "700", marginTop: 8 },
  muted: { color: colors.muted },
  input: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 10,
    padding: spacing.md,
    color: colors.text,
    backgroundColor: colors.panel,
  },
  btn: {
    backgroundColor: colors.mint,
    padding: spacing.md,
    borderRadius: 10,
    alignItems: "center",
  },
  btnText: { color: colors.ink, fontWeight: "700" },
  ghost: { paddingVertical: spacing.sm, alignItems: "center" },
  link: { color: colors.mint, fontWeight: "600" },
  panel: {
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.panel,
    borderRadius: 12,
    padding: spacing.md,
    gap: spacing.sm,
  },
  error: { color: colors.danger },
  ok: { color: colors.mint },
});
