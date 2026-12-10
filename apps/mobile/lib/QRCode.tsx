import { View } from "react-native";
import SvgQRCode from "react-native-qrcode-svg";
import { colors } from "./theme";

/** Real QR via react-native-qrcode-svg (native / EAS builds). */
export function QRCode({
  value,
  size = 200,
}: {
  value: string;
  size?: number;
}) {
  return (
    <View
      style={{
        width: size,
        height: size,
        backgroundColor: colors.bg,
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      <SvgQRCode
        value={value || "bitajo"}
        size={size}
        backgroundColor={colors.bg}
        color={colors.ink}
      />
    </View>
  );
}
