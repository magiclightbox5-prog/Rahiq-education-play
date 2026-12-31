import type { ColorValue, StyleProp, ViewStyle } from "react-native";
import Svg, { Path } from "react-native-svg";
import { iconPath } from "@/shared/icon-paths";

export type AppIconProps = {
  name: string;
  size?: number;
  color?: ColorValue;
  style?: StyleProp<ViewStyle>;
  accessibilityLabel?: string;
};

/** Icons are vector drawings rather than private-use font characters. */
export function MaterialCommunityIcons({
  name, size = 24, color = "#183C38", style, accessibilityLabel,
}: AppIconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 512 512"
      style={[{ flexShrink: 0 }, style]} accessible={!!accessibilityLabel}
      accessibilityLabel={accessibilityLabel} importantForAccessibility={accessibilityLabel ? "yes" : "no"}
      aria-hidden={!accessibilityLabel}>
      <Path d={iconPath(name)} fill={color} />
    </Svg>
  );
}
export default MaterialCommunityIcons;
