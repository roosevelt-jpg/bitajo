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
  type ViewStyle,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { router } from "expo-router";
import { Icon, type IconName } from "./Icon";
import { colors, fonts, radius, spacing } from "./theme";

export function Screen({
  children,
  style,
  brand,
  ...rest
}: ScrollViewProps & { brand?: boolean }) {
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: brand ? colors.brand : colors.bg }}>
      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={[styles.screen, style]}
        keyboardShouldPersistTaps="handled"
        {...rest}
      >
        {children}
      </ScrollView>
    </SafeAreaView>
  );
}

export function Header({
  title,
  onBack,
  right,
}: {
  title?: string;
  onBack?: () => void;
  right?: ReactNode;
}) {
  return (
    <View style={styles.header}>
      {onBack ? (
        <Pressable
          onPress={onBack}
          style={styles.iconBtn}
          accessibilityLabel="Back"
          hitSlop={8}
        >
          <Icon name="left" color={colors.ink} />
        </Pressable>
      ) : (
        <View style={styles.sp} />
      )}
      <Text style={styles.headerTitle}>{title ?? ""}</Text>
      {right ?? <View style={styles.sp} />}
    </View>
  );
}

export function BrandTitle({ subtitle }: { subtitle?: string }) {
  return (
    <View style={{ gap: 4, marginBottom: spacing.md }}>
      <Text style={styles.brand}>bitajo</Text>
      {subtitle ? <Text style={styles.muted}>{subtitle}</Text> : null}
    </View>
  );
}

export function Title({ children }: { children: ReactNode }) {
  return <Text style={styles.title}>{children}</Text>;
}

export function Muted({ children }: { children: ReactNode }) {
  return <Text style={styles.muted}>{children}</Text>;
}

export function Field(props: TextInputProps) {
  return (
    <TextInput
      placeholderTextColor={colors.muted}
      {...props}
      style={[styles.input, props.style]}
    />
  );
}

type BtnVariant = "primary" | "lime" | "ghost" | "danger";

export function Button({
  label,
  onPress,
  busy,
  disabled,
  variant = "primary",
  block,
  icon,
}: {
  label: string;
  onPress: () => void;
  busy?: boolean;
  disabled?: boolean;
  variant?: BtnVariant;
  block?: boolean;
  icon?: IconName;
}) {
  const bg =
    variant === "lime"
      ? colors.lime
      : variant === "ghost"
        ? "transparent"
        : variant === "danger"
          ? colors.down
          : colors.brand;
  const fg =
    variant === "lime"
      ? colors.limeInk
      : variant === "ghost"
        ? colors.ink
        : colors.onBrand;
  return (
    <Pressable
      style={[
        styles.btn,
        { backgroundColor: bg, borderColor: variant === "ghost" ? colors.line : "transparent" },
        block && { alignSelf: "stretch" },
        (disabled || busy) && { opacity: 0.55 },
      ]}
      onPress={onPress}
      disabled={disabled || busy}
    >
      {busy ? (
        <ActivityIndicator color={fg} />
      ) : (
        <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
          {icon ? <Icon name={icon} size={18} color={fg} /> : null}
          <Text style={[styles.btnText, { color: fg }]}>{label}</Text>
        </View>
      )}
    </Pressable>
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
    <Button label={label} onPress={onPress} busy={busy} disabled={disabled} variant="primary" block />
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
  return <Button label={label} onPress={onPress} disabled={disabled} variant="ghost" block />;
}

export function Panel({
  children,
  soft,
  style,
}: {
  children: ReactNode;
  soft?: boolean;
  style?: ViewStyle;
}) {
  return (
    <View style={[styles.panel, soft && { backgroundColor: colors.surface, borderWidth: 0 }, style]}>
      {children}
    </View>
  );
}

export function ErrorText({ children }: { children: string | null }) {
  if (!children) return null;
  return <Text style={styles.error}>{children}</Text>;
}

export function OkText({ children }: { children: string | null }) {
  if (!children) return null;
  return <Text style={styles.ok}>{children}</Text>;
}

export function Avatar({
  initials,
  size = 40,
}: {
  initials: string;
  size?: number;
}) {
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: size / 2,
        backgroundColor: colors.brandSoft,
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      <Text style={{ color: colors.brand, fontWeight: "700", fontSize: size * 0.35 }}>
        {initials}
      </Text>
    </View>
  );
}

export function IconButton({
  name,
  onPress,
  badge,
  accessibilityLabel,
}: {
  name: IconName;
  onPress: () => void;
  badge?: boolean;
  accessibilityLabel?: string;
}) {
  return (
    <Pressable
      onPress={onPress}
      style={styles.iconBtn}
      accessibilityLabel={accessibilityLabel}
      hitSlop={8}
    >
      <Icon name={name} color={colors.ink} />
      {badge ? <View style={styles.dot} /> : null}
    </Pressable>
  );
}

export function Tile({
  icon,
  label,
  onPress,
}: {
  icon: IconName;
  label: string;
  onPress: () => void;
}) {
  return (
    <Pressable onPress={onPress} style={styles.tile}>
      <View style={styles.tileIc}>
        <Icon name={icon} color={colors.ink} />
      </View>
      <Text style={styles.tileLabel}>{label}</Text>
    </Pressable>
  );
}

export function ListItem({
  icon,
  title,
  subtitle,
  right,
  onPress,
}: {
  icon?: ReactNode;
  title: string;
  subtitle?: string;
  right?: ReactNode;
  onPress?: () => void;
}) {
  const body = (
    <View style={styles.li}>
      {icon ? <View style={{ marginRight: 12 }}>{icon}</View> : null}
      <View style={{ flex: 1 }}>
        <Text style={styles.liTitle}>{title}</Text>
        {subtitle ? <Text style={styles.liSub}>{subtitle}</Text> : null}
      </View>
      {right}
    </View>
  );
  if (!onPress) return body;
  return <Pressable onPress={onPress}>{body}</Pressable>;
}

export function ProgressBar({ pct }: { pct: number }) {
  return (
    <View style={styles.progressTrack}>
      <View style={[styles.progressFill, { width: `${Math.max(0, Math.min(100, pct))}%` }]} />
    </View>
  );
}

export function Pill({
  label,
  active,
  onPress,
}: {
  label: string;
  active?: boolean;
  onPress?: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      style={[
        styles.pill,
        active && { backgroundColor: colors.brandSoft },
      ]}
    >
      <Text style={[styles.pillText, active && { color: colors.brand }]}>{label}</Text>
    </Pressable>
  );
}

/** Soft promo / alert strip used on home and spend surfaces. */
export function Banner({
  title,
  body,
  tone = "brand",
  onPress,
}: {
  title: string;
  body?: string;
  tone?: "brand" | "lime" | "warn";
  onPress?: () => void;
}) {
  const bg =
    tone === "lime" ? colors.lime : tone === "warn" ? colors.warnSoft : colors.brandSoft;
  const fg = tone === "lime" ? colors.limeInk : tone === "warn" ? colors.warn : colors.brand;
  const content = (
    <View style={[styles.banner, { backgroundColor: bg }]}>
      <View style={{ flex: 1, gap: 2 }}>
        <Text style={[styles.bannerTitle, { color: fg }]}>{title}</Text>
        {body ? <Text style={[styles.bannerBody, { color: colors.ink }]}>{body}</Text> : null}
      </View>
      {onPress ? <Icon name="right" size={16} color={fg} /> : null}
    </View>
  );
  if (!onPress) return content;
  return <Pressable onPress={onPress}>{content}</Pressable>;
}

export function EmptyState({
  icon = "list",
  title,
  body,
  actionLabel,
  onAction,
}: {
  icon?: IconName;
  title: string;
  body?: string;
  actionLabel?: string;
  onAction?: () => void;
}) {
  return (
    <View style={styles.empty}>
      <View style={styles.emptyIc}>
        <Icon name={icon} color={colors.muted} size={28} />
      </View>
      <Text style={styles.emptyTitle}>{title}</Text>
      {body ? <Text style={styles.emptyBody}>{body}</Text> : null}
      {actionLabel && onAction ? (
        <Button label={actionLabel} onPress={onAction} variant="ghost" />
      ) : null}
    </View>
  );
}

export function Switch({
  value,
  onChange,
}: {
  value: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <Pressable
      onPress={() => onChange(!value)}
      style={[styles.switchTrack, value && styles.switchOn]}
      accessibilityRole="switch"
      accessibilityState={{ checked: value }}
    >
      <View style={[styles.switchThumb, value && styles.switchThumbOn]} />
    </Pressable>
  );
}

export function Toast({ message }: { message: string | null }) {
  if (!message) return null;
  return (
    <View style={styles.toast}>
      <Text style={styles.toastText}>{message}</Text>
    </View>
  );
}

/** Navigate helper used by screens that still hardcode destinations. */
export function go(path: string) {
  router.push(path as never);
}

const styles = StyleSheet.create({
  screen: {
    padding: spacing.lg,
    gap: spacing.sm,
    paddingBottom: 48,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    minHeight: 48,
    marginBottom: spacing.sm,
  },
  headerTitle: {
    flex: 1,
    textAlign: "center",
    fontSize: 17,
    fontWeight: "700",
    color: colors.ink,
    fontFamily: fonts.displaySemi,
  },
  sp: { width: 44 },
  brand: {
    color: colors.brand,
    fontSize: 34,
    fontWeight: "800",
    fontFamily: fonts.displayExtra,
    letterSpacing: -0.5,
  },
  title: {
    color: colors.ink,
    fontSize: 24,
    fontWeight: "700",
    marginTop: 8,
    fontFamily: fonts.display,
    letterSpacing: -0.4,
  },
  muted: { color: colors.muted, fontFamily: fonts.text },
  input: {
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: radius.sm,
    padding: spacing.md,
    color: colors.ink,
    backgroundColor: colors.bg,
    minHeight: 48,
    fontFamily: fonts.text,
  },
  btn: {
    minHeight: 48,
    paddingHorizontal: 20,
    borderRadius: radius.pill,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
  },
  btnText: { fontWeight: "600", fontSize: 15, fontFamily: fonts.textSemi },
  panel: {
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.bg,
    borderRadius: radius.lg,
    padding: spacing.md,
    gap: spacing.sm,
  },
  error: { color: colors.down, fontFamily: fonts.text },
  ok: { color: colors.up, fontFamily: fonts.text },
  iconBtn: {
    width: 44,
    height: 44,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.bg,
    alignItems: "center",
    justifyContent: "center",
    position: "relative",
  },
  dot: {
    position: "absolute",
    top: 9,
    right: 10,
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.down,
    borderWidth: 2,
    borderColor: colors.bg,
  },
  tile: { alignItems: "center", gap: 6, width: 72 },
  tileIc: {
    width: 52,
    height: 52,
    borderRadius: 18,
    backgroundColor: colors.surface,
    alignItems: "center",
    justifyContent: "center",
  },
  tileLabel: {
    fontSize: 12,
    fontWeight: "600",
    color: colors.ink,
    textAlign: "center",
    fontFamily: fonts.textSemi,
  },
  li: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.line,
  },
  liTitle: { color: colors.ink, fontWeight: "600", fontFamily: fonts.textSemi },
  liSub: { color: colors.muted, fontSize: 13, marginTop: 2, fontFamily: fonts.text },
  progressTrack: {
    height: 6,
    borderRadius: 999,
    backgroundColor: colors.surface2,
    overflow: "hidden",
  },
  progressFill: { height: "100%", backgroundColor: colors.brand, borderRadius: 999 },
  pill: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: radius.pill,
    backgroundColor: colors.surface,
  },
  pillText: { fontSize: 13, fontWeight: "600", color: colors.muted, fontFamily: fonts.textSemi },
  banner: {
    borderRadius: radius.lg,
    padding: spacing.md,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  bannerTitle: { fontWeight: "700", fontFamily: fonts.textBold, fontSize: 14 },
  bannerBody: { fontFamily: fonts.text, fontSize: 13, opacity: 0.9 },
  empty: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: spacing.xl,
    gap: 8,
  },
  emptyIc: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: colors.surface,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 4,
  },
  emptyTitle: {
    color: colors.ink,
    fontWeight: "700",
    fontFamily: fonts.displaySemi,
    fontSize: 18,
    textAlign: "center",
  },
  emptyBody: {
    color: colors.muted,
    fontFamily: fonts.text,
    textAlign: "center",
    maxWidth: 280,
  },
  switchTrack: {
    width: 48,
    height: 28,
    borderRadius: radius.pill,
    backgroundColor: colors.surface2,
    padding: 3,
    justifyContent: "center",
  },
  switchOn: { backgroundColor: colors.brand },
  switchThumb: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: colors.bg,
  },
  switchThumbOn: { alignSelf: "flex-end" },
  toast: {
    position: "absolute",
    left: spacing.lg,
    right: spacing.lg,
    bottom: 28,
    backgroundColor: colors.ink,
    borderRadius: radius.lg,
    paddingHorizontal: spacing.md,
    paddingVertical: 12,
  },
  toastText: {
    color: "#fff",
    textAlign: "center",
    fontFamily: fonts.textSemi,
    fontWeight: "600",
  },
});
